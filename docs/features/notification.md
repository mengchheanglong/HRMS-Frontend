# notification: notifications and announcements

**Owner:** Vy Seoul · **SRS:** 3.15 (NOT-01 to NOT-04) · **Folder:** `src/app/features/notification`

**API contract:** [notification in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/notification.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `NOTIFICATION_ROUTES`, `ANNOUNCEMENT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/notifications` | `NotificationListPage` | Signed in | All notifications, unread and subject filters |
| `/announcements` | `AnnouncementListPage` | Signed in | Announcements for me; HR also manages them |
| `/announcements/new` | `AnnouncementFormPage` | `announcement:manage` | Write and choose the audience |
| `/announcements/:id` | `AnnouncementDetailPage` | `announcement:manage` | Edit a draft, publish, withdraw, read counts |

## Components

| Component | Purpose |
| --- | --- |
| `NotificationItem` | Icon, text, time, unread mark |
| `AudiencePicker` | Everyone, departments or employees |

## Behaviour

- The bell in the header belongs to the workspace layout and reads `NotificationCountStore` in `core`.
- Ask for the count every 60 seconds, only while the page is visible, and again when it becomes visible.
- Selecting a notification marks it read and opens `linkPath`. Accept only a path that starts with a single `/`.
- If the linked page is no longer available, show the normal not-found state.
- Publishing shows the audience and asks for confirmation.

## Tests

- NOT-03: reading one lowers the count by one
- NOT-04: publishing needs an audience
- An outside address in `linkPath` is not opened
