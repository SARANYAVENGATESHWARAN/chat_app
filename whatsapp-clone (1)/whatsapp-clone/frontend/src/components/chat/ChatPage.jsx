// src/components/chat/ChatPage.jsx
import { useState } from "react";
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";
import { useChat } from "../../context/ChatContext";

export default function ChatPage() {
  const { activeConversation } = useChat();
  const [showMobileSidebar, setShowMobileSidebar] = useState(true);

  return (
    <div className="h-screen flex bg-chat-sidebar overflow-hidden">
      {/* Sidebar */}
      <div
        className={`
          ${showMobileSidebar ? "flex" : "hidden"} md:flex
          w-full md:w-[380px] lg:w-[400px] flex-shrink-0
          flex-col border-r border-chat-border
        `}
      >
        <Sidebar onSelectConversation={() => setShowMobileSidebar(false)} />
      </div>

      {/* Chat Window */}
      <div
        className={`
          ${!showMobileSidebar || activeConversation ? "flex" : "hidden"} md:flex
          flex-1 flex-col
        `}
      >
        {activeConversation ? (
          <ChatWindow onBack={() => setShowMobileSidebar(true)} />
        ) : (
          /* Empty state for desktop */
          <div className="flex-1 flex flex-col items-center justify-center chat-bg">
            <div className="text-center max-w-sm px-4">
              <div className="w-32 h-32 mx-auto mb-6 opacity-20">
                <svg viewBox="0 0 303 172" xmlns="http://www.w3.org/2000/svg" fill="#00a884">
                  <path d="M229.565 160.229..." />
                </svg>
              </div>
              <h2 className="text-3xl font-light text-gray-300 mb-2">WhatsApp Clone</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Send and receive messages without keeping your phone online.
                <br />
                Use WhatsApp on up to 4 linked devices and 1 phone.
              </p>
              <div className="mt-6 w-16 h-0.5 bg-gray-700 mx-auto" />
              <p className="mt-4 text-xs text-gray-600">
                Select a conversation to start chatting
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
