# Build and deployment

`deploy.yml` does not exist yet. It is part of the hosting work. Server setup, environments and backups are in the backend [deployment guide](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/deployment.md).

## 1. Container

A multi-stage `Dockerfile` builds with Node.js and serves the result with Nginx as a non-root user. The image contains no secrets and no environment-specific address, so the same image runs in staging and production.

## 2. Nginx

| Path | Behaviour |
| --- | --- |
| `/api/` | Proxy to `http://api:8080`; sets the client IP and request ID headers and replaces any that the client sent |
| Files with a hash in the name | Cached for one year, immutable |
| `/index.html` | Never cached |
| Everything else | Falls back to `index.html` for Angular routing |

It also redirects HTTP to HTTPS, sets the [security headers](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md#7-input-and-transport), compresses text and limits uploads to 25 MB, enough for a CV and three supporting documents. TLS certificates (`fullchain.pem` and `privkey.pem`) are mounted at `/etc/nginx/certs` and are not part of the image. Inside the container Nginx listens on 8080 and 8443; map them to 80 and 443.

## 3. Network

The container joins the `hrms-net` Docker network created by the backend's Compose file. Only this container publishes ports 80 and 443.

## 4. CI/CD

| Workflow | Trigger | Steps |
| --- | --- | --- |
| `ci.yml` | Pull request and push to `main` | `npm ci`, format check, `npm test`, `npm run build`, build image |
| `e2e.yml` | Manual and nightly | Start the backend image with demo data, run Playwright |
| `deploy.yml` | Manual, or a version tag | Push image, update the container on the VPS, check the login page |

Deploy the backend first when both change. To roll back, start the previous image tag.
