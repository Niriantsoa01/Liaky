import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

const Chat = ({ currentUserEmail, setCurrentUserEmail, isAdmin }) => {
  const [currentConversationId, setCurrentConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [userMessage, setUserMessage] = useState("");
  const [userEmailInput, setUserEmailInput] = useState(currentUserEmail || "");
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [isAdminTyping, setIsAdminTyping] = useState(false);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  const createNewConversation = useCallback(async (email) => {
    try {
      if (!email || typeof email !== "string" || email.trim() === "") {
        console.error(
          "Invalid email provided to createNewConversation:",
          email
        );
        return;
      }
      const conversationsRef = collection(db, "conversations");
      const docRef = await addDoc(conversationsRef, {
        userEmail: email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        status: "open",
        isUserTyping: false,
        isAdminTyping: false,
        adminUnread: true,
        userUnread: false,
      });
      setCurrentConversationId(docRef.id);
      // Send welcome message
      const messagesRef = collection(
        db,
        "conversations",
        docRef.id,
        "messages"
      );
      await addDoc(messagesRef, {
        sender: "admin",
        content: "Bonjour ! Je suis Liaky, Que puis-je faire pour vous aujourd'hui ?",
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error creating new conversation:", error);
    }
  }, []);

  const loadConversation = useCallback(
    async (email) => {
      try {
        if (!email || typeof email !== "string" || email.trim() === "") {
          console.error("Invalid email provided to loadConversation:", email);
          return;
        }
        const conversationsRef = collection(db, "conversations");
        const q = query(
          conversationsRef,
          where("userEmail", "==", email),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
          await createNewConversation(email);
        } else {
          const doc = querySnapshot.docs[0];
          setCurrentConversationId(doc.id);
          setMessages([]);
        }
      } catch (error) {
        console.error("Error loading conversation:", error);
      }
    },
    [createNewConversation]
  );

  useEffect(() => {
    if (currentUserEmail) {
      loadConversation(currentUserEmail);
    }
  }, [currentUserEmail, loadConversation]);

  useEffect(() => {
    if (currentConversationId) {
      const messagesRef = collection(
        db,
        "conversations",
        currentConversationId,
        "messages"
      );
      const q = query(messagesRef, orderBy("timestamp"));
      const unsubscribeMessages = onSnapshot(q, (snapshot) => {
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

      const conversationDoc = doc(db, "conversations", currentConversationId);
      const unsubscribeTyping = onSnapshot(conversationDoc, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setIsUserTyping(data.isUserTyping || false);
          setIsAdminTyping(data.isAdminTyping || false);
        }
      });

      return () => {
        unsubscribeMessages();
        unsubscribeTyping();
      };
    }
  }, [currentConversationId]);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const saveUserEmail = () => {
    if (!validateEmail(userEmailInput)) {
      alert("Please enter a valid email address");
      return;
    }
    setCurrentUserEmail(userEmailInput);
    localStorage.setItem("userEmail", userEmailInput);
  };

  const sendUserMessage = async () => {
    if (!userMessage.trim()) return;
    if (!currentConversationId) {
      alert("Please save your email first");
      return;
    }
    const messagesRef = collection(
      db,
      "conversations",
      currentConversationId,
      "messages"
    );
    await addDoc(messagesRef, {
      sender: "user",
      content: userMessage.trim(),
      timestamp: serverTimestamp(),
    });
    setUserMessage("");
    const conversationDoc = doc(db, "conversations", currentConversationId);
    await updateDoc(conversationDoc, {
      updatedAt: serverTimestamp(),
      adminUnread: true,
      lastMessage: userMessage.trim(),
    });
  };

  const handleUserTyping = async () => {
    if (!isAdmin && currentConversationId) {
      const conversationDoc = doc(db, "conversations", currentConversationId);
      await updateDoc(conversationDoc, {
        isUserTyping: true,
        lastTypingTime: new Date(),
      });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(async () => {
        await updateDoc(conversationDoc, {
          isUserTyping: false,
        });
      }, 2000);
    }
  };

  return (
    <div className="lg:col-span-2 bg-white rounded-lg shadow-md overflow-hidden flex flex-col">
      {!currentUserEmail && (
        <div className="p-4 border-b border-gray-200 bg-indigo-50">
          <p className="text-sm text-gray-600 mb-1">
            Please enter your email to receive replies:
          </p>
          <div className="flex space-x-2">
            <input
              type="email"
              placeholder="your@email.com"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={userEmailInput}
              onChange={(e) => setUserEmailInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter") saveUserEmail();
              }}
            />
            <button
              onClick={saveUserEmail}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
            >
              Save
            </button>
          </div>
        </div>
      )}
      <div className="p-4 border-b border-gray-200 bg-indigo-50">
        <h2 className="text-lg font-semibold text-indigo-700">
          Chat with Support
        </h2>
        <p className="text-sm text-gray-600">
          We'll respond as soon as possible
        </p>
      </div>
      <div className="chat-container p-4 overflow-y-auto flex-1">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <i className="fas fa-comments text-4xl mb-2 text-indigo-300"></i>
            <p>Start the conversation by sending a message</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`mb-4 ${
              msg.sender === "user" ? "text-right" : "text-left"
            }`}
          >
            <div
              className={`inline-block px-4 py-2 rounded-lg max-w-xs md:max-w-md lg:max-w-lg ${
                msg.sender === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 text-gray-800"
              }`}
            >
              {msg.content}
            </div>
            <div className="text-xs mt-1 text-gray-500">
              {msg.timestamp?.toDate
                ? msg.timestamp
                    .toDate()
                    .toLocaleTimeString([], {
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
        {isAdminTyping && !isAdmin && (
          <div className="text-xs text-gray-500 mb-2">
            <div className="flex items-center">
              <span className="typing-indicator"></span>
              <span className="typing-indicator"></span>
              <span className="typing-indicator"></span>
              <span className="ml-2">Admin is typing...</span>
            </div>
          </div>
        )}
        <div className="flex space-x-2">
          <input
            type="text"
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter") sendUserMessage();
            }}
            onInput={handleUserTyping}
            disabled={!currentUserEmail}
          />
          <button
            onClick={sendUserMessage}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
            disabled={!currentUserEmail}
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
