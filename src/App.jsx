import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Chat from "./components/Chat";
import AdminPanel from "./components/AdminPanel";
import AdminLogin from "./components/AdminLogin";
import EmailModal from "./components/EmailModal";

const App = () => {
  const [currentUserEmail, setCurrentUserEmail] = useState(localStorage.getItem("userEmail") || "");
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState("");
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("Reply to your support request");
  const [emailBody, setEmailBody] = useState("");

  const openEmailModal = (subject, body) => {
    setEmailSubject(subject);
    setEmailBody(body);
    setEmailModalOpen(true);
  };

  const closeEmailModal = () => {
    setEmailModalOpen(false);
  };

  const sendEmailNotification = (subject, body) => {
    // In a real app, send email via cloud function or API
    console.log(`Email sent with subject: ${subject} and body: ${body}`);
    setEmailModalOpen(false);
  };

  return (
    <Router>
      <div className="container mx-auto p-4 bg-gray-100 min-h-screen flex flex-col items-center justify-center">  
        <Routes>
          <Route
            path="/chat"
            element={
              <Chat
                currentUserEmail={currentUserEmail}
                setCurrentUserEmail={setCurrentUserEmail}
                isAdmin={isAdmin}
              />
            }
          />
          <Route
            path="/admin/login"
            element={<AdminLogin setIsAdmin={setIsAdmin} />}
          />
          <Route
            path="/admin"
            element={
              isAdmin ? (
                <AdminPanel
                  isAdmin={isAdmin}
                  currentConversationId={currentConversationId}
                  setCurrentConversationId={setCurrentConversationId}
                  openEmailModal={openEmailModal}
                />
              ) : (
                <Navigate to="/admin/login" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/chat" replace />} />
        </Routes>

        <EmailModal
          isOpen={emailModalOpen}
          onClose={closeEmailModal}
          onSend={sendEmailNotification}
          defaultSubject={emailSubject}
          defaultBody={emailBody}
        />
      </div>
    </Router>
  );
};

export default App;
