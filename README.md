# Chat App - Admin Email Notification Setup

## Firebase Cloud Functions for Email Notifications

This project includes a Firebase Cloud Function to send email notifications to the admin when a new user message is added to Firestore.

### Setup Instructions

1. **Navigate to the functions directory:**

```bash
cd functions
```

2. **Install dependencies:**

```bash
npm install
```

3. **Set Firebase environment config variables:**

You need to set the following environment variables for the Firebase functions:

- `admin.email` - The admin email address to receive notifications.
- `smtp.host` - SMTP server host.
- `smtp.port` - SMTP server port.
- `smtp.secure` - `true` if using SSL (port 465), otherwise `false`.
- `smtp.user` - SMTP username.
- `smtp.pass` - SMTP password.

Set them using the Firebase CLI:

```bash
firebase functions:config:set admin.email="admin@example.com" smtp.host="smtp.example.com" smtp.port=587 smtp.secure=false smtp.user="smtp-user" smtp.pass="smtp-password"
```

4. **Deploy the cloud functions:**

```bash
firebase deploy --only functions
```

5. **Testing:**

Send a message as a user in the chat app. The admin should receive an email notification with the message content.

---

Make sure you have the Firebase CLI installed and configured with your project.

For more information, see the [Firebase Functions documentation](https://firebase.google.com/docs/functions).
