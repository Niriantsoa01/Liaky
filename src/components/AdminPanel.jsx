import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  collection,
  query,
  orderBy,
  getDocs,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";

const AdminPanel = ({ isAdmin, currentConversationId, setCurrentConversationId }) => {
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [adminMessage, setAdminMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [adminTyping, setAdminTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isAdmin) {
      loadConversations();
      listenForAdminNotifications();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (currentConversationId) {
      loadMessages(currentConversationId);
      listenForMessages(currentConversationId);
      listenForTyping(currentConversationId);
      markAsRead(currentConversationId);
    }
  }, [currentConversationId, loadMessages, listenForMessages]);

  const loadConversations = async () => {
    const conversationsRef = collection(db, "conversations");
    const q = query(conversationsRef, orderBy("updatedAt", "desc"));
    const querySnapshot = await getDocs(q);
    const convos = [];
    querySnapshot.forEach((doc) => {
      convos.push({ id: doc.id, ...doc.data() });
    });
    setConversations(convos);
  };

  const listenForAdminNotifications = () => {
    const conversationsRef = collection(db, "conversations");
    const q = query(conversationsRef, where("adminUnread", "==", true));
    onSnapshot(q, (snapshot) => {
      const convos = [];
      snapshot.forEach((doc) => {
        convos.push({ id: doc.id, ...doc.data() });
      });
      setConversations((prev) => {
        const updated = prev.map((c) => {
          const found = convos.find((nc) => nc.id === c.id);
          return found ? { ...c, adminUnread: true } : { ...c, adminUnread: false };
        });
        return updated;
      });
    });
  };

  const loadMessages = useCallback(async (conversationId) => {
    const messagesRef = collection(db, "conversations", conversationId, "messages");
    const q = query(messagesRef, orderBy("timestamp"));
    const querySnapshot = await getDocs(q);
    const msgs = [];
    querySnapshot.forEach((doc) => {
      msgs.push(doc.data());
    });
    setMessages(msgs);
    scrollToBottom();
  }, []);

  const listenForMessages = useCallback((conversationId) => {
    const messagesRef = collection(db, "conversations", conversationId, "messages");
    const q = query(messagesRef, orderBy("timestamp"));
    return onSnapshot(q, (snapshot) => {
      const newMessages = [];
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          newMessages.push(change.doc.data());
        }
      });
      if (newMessages.length > 0) {
        setMessages((prev) => [...prev, ...newMessages]);
        scrollToBottom();
      }
    });
  }, []);

  const listenForTyping = (conversationId) => {
    const conversationDoc = doc(db, "conversations", conversationId);
    return onSnapshot(conversationDoc, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setAdminTyping(data.isUserTyping || false);
      }
    });
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const sendAdminReply = async () => {
    if (!adminMessage.trim() || !currentConversationId) return;
    const messagesRef = collection(db, "conversations", currentConversationId, "messages");
    await addDoc(messagesRef, {
      sender: "admin",
      content: adminMessage.trim(),
      timestamp: new Date(),
    });
    setAdminMessage("");
    const conversationDoc = doc(db, "conversations", currentConversationId);
    await updateDoc(conversationDoc, {
      updatedAt: new Date(),
      userUnread: true,
      lastMessage: adminMessage.trim(),
    });
  };

  const markAsResolved = async () => {
    if (!currentConversationId) return;
    const conversationDoc = doc(db, "conversations", currentConversationId);
    await updateDoc(conversationDoc, {
      status: "resolved",
    });
    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentConversationId ? { ...c, status: "resolved" } : c
      )
    );
  };

  const markAsRead = async (conversationId) => {
    const conversationDoc = doc(db, "conversations", conversationId);
    await updateDoc(conversationDoc, {
      adminUnread: false,
    });
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, adminUnread: false } : c
      )
    );
  };

  const filteredConversations = conversations.filter((c) => {
    const email = c.userEmail.toLowerCase();
    const lastMsg = (c.lastMessage || "").toLowerCase();
    const q = searchQuery.toLowerCase();
    return email.includes(q) || lastMsg.includes(q);
  });

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden flex flex-col">
      <div className="p-4 border-b border-gray-200 bg-indigo-50">
        <input
          type="text"
          placeholder="Search conversations..."
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
          {filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className={`p-3 hover:bg-gray-50 cursor-pointer ${
                conv.adminUnread ? "bg-blue-50" : ""
              }`}
              onClick={() => setCurrentConversationId(conv.id)}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4
                    className={`font-medium ${
                      conv.adminUnread ? "text-blue-700" : "text-gray-800"
                    }`}
                  >
                    {conv.userEmail}
                  </h4>
                  <p className="text-sm text-gray-600 truncate">
                    {conv.lastMessage || "No messages yet"}
                  </p>
                </div>
                <div className="text-xs text-gray-500">
                  {conv.updatedAt?.toDate
                    ? conv.updatedAt.toDate().toLocaleString()
                    : ""}
                </div>
              </div>
              <div className="flex mt-1">
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    conv.status === "open"
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {conv.status}
                </span>
                {conv.adminUnread && (
                  <span className="ml-2 text-xs bg-red-500 text-white rounded-full px-2 py-1">
                    New
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col flex-1">
          <div
            className="flex-1 overflow-y-auto p-4"
            style={{ maxHeight: "24rem" }}
          >
            {messages.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <i className="fas fa-comments text-4xl mb-2 text-indigo-300"></i>
                <p>Select a conversation to view messages</p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`mb-4 ${
                  msg.sender === "admin" ? "text-right" : "text-left"
                }`}
              >
                <div
                  className={`inline-block px-4 py-2 rounded-lg max-w-xs md:max-w-md lg:max-w-lg ${
                    msg.sender === "admin"
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-200 text-gray-800"
                  }`}
                >
                  {msg.content}
                </div>
                <div className="text-xs mt-1 text-gray-500">
                  {msg.timestamp?.toDate
                    ? msg.timestamp.toDate().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            {adminTyping && (
              <div className="text-xs text-gray-500 mb-2">
                <div className="flex items-center">
                  <span className="typing-indicator"></span>
                  <span className="typing-indicator"></span>
                  <span className="typing-indicator"></span>
                  <span className="ml-2">User is typing...</span>
                </div>
              </div>
            )}
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Type your reply..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={adminMessage}
                onChange={(e) => setAdminMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") sendAdminReply();
                }}
              />
              <button
                onClick={sendAdminReply}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                <i className="fas fa-paper-plane"></i>
              </button>
            </div>
            <div className="mt-2 flex justify-between items-center">
              <button
                onClick={markAsResolved}
                className="text-sm bg-green-100 text-green-800 px-3 py-1 rounded hover:bg-green-200"
              >
                <i className="fas fa-check-circle mr-1"></i> Mark as resolved
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
