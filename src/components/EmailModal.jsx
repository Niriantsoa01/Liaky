import React, { useState, useEffect } from "react";

const EmailModal = ({ isOpen, onClose, onSend, defaultSubject, defaultBody }) => {
  const [subject, setSubject] = useState(defaultSubject || "");
  const [body, setBody] = useState(defaultBody || "");

  useEffect(() => {
    if (isOpen) {
      setSubject(defaultSubject || "");
      setBody(defaultBody || "");
    }
  }, [isOpen, defaultSubject, defaultBody]);

  const handleSend = () => {
    if (!subject.trim() || !body.trim()) {
      alert("Please fill in all fields");
      return;
    }
    onSend(subject.trim(), body.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-4 border-b bg-indigo-600 text-white">
          <h3 className="text-lg font-semibold">Send Email Notification</h3>
        </div>
        <div className="p-4">
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-medium mb-1">Subject</label>
            <input
              type="text"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-medium mb-1">Message</label>
            <textarea
              rows="5"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
        </div>
        <div className="p-4 border-t flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Send Email
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailModal;
