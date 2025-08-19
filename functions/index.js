const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

const db = admin.firestore();

// Configure email transport using environment variables
const transporter = nodemailer.createTransport({
  host: functions.config().smtp.host,
  port: functions.config().smtp.port,
  secure: functions.config().smtp.secure, // true for 465, false for other ports
  auth: {
    user: functions.config().smtp.user,
    pass: functions.config().smtp.pass,
  },
});

// Admin email from environment config
const adminEmail = functions.config().admin.email;

exports.sendEmailOnNewMessage = functions.firestore
  .document("conversations/{conversationId}/messages/{messageId}")
  .onCreate(async (snap, context) => {
    const messageData = snap.data();

    // Only send email for user messages, not admin messages
    if (messageData.sender !== "user") {
      return null;
    }

    // Get conversation info to include user email
    const conversationId = context.params.conversationId;
    const conversationDoc = await db.collection("conversations").doc(conversationId).get();
    const conversationData = conversationDoc.data();

    const userEmail = conversationData?.userEmail || "unknown user";

    const appLink = functions.config().app?.url || "https://your-app-url.com";

    const mailOptions = {
      from: `"Chat App" <${functions.config().smtp.user}>`,
      to: adminEmail,
      subject: "Un nouveau message est arrivé !",
      text: `Un nouveau message est arrivé ! Cliquez ici pour répondre : ${appLink}`,
      html: `<p>Un nouveau message est arrivé !</p><p><a href="${appLink}">Cliquez ici pour répondre</a></p>`,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log("Email sent to admin:", adminEmail);
    } catch (error) {
      console.error("Error sending email:", error);
    }

    return null;
  });
