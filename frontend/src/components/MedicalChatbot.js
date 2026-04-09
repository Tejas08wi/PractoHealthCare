import React, { useEffect, useMemo, useRef, useState } from 'react';

const MedicalChatbot = ({ token, userId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Hi, I am Medica. Ask me about your symptoms and I will guide you.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const sessionId = useMemo(() => {
    const safeUserId = userId || 'guest';
    return `dashboard-${safeUserId}`;
  }, [userId]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const trimmedInput = input.trim();

    if (!trimmedInput || !token || isSending) {
      return;
    }

    const userMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: trimmedInput
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setError('');
    setIsSending(true);

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/chatbot/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: trimmedInput,
          sessionId
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || 'Unable to get response from chatbot');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: payload?.data?.reply || 'Sorry, I could not generate a response right now.'
        }
      ]);
    } catch (requestError) {
      setError(requestError.message || 'Failed to contact chatbot');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {isOpen ? (
        <div className="w-[94vw] sm:w-[440px] lg:w-[500px] h-[640px] max-h-[82vh] bg-white/95 backdrop-blur border border-blue-100 rounded-3xl shadow-[0_22px_60px_-18px_rgba(15,23,42,0.45)] flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-primary-700 via-primary-600 to-blue-500 text-white px-5 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-wide">AI Medical Assistant</h2>
              <p className="text-xs text-blue-100">Medica is online and ready to help</p>
            </div>
            <button
              type="button"
              className="text-white/90 hover:text-white text-2xl leading-none w-8 h-8 rounded-full bg-white/15 hover:bg-white/25"
              onClick={() => setIsOpen(false)}
              aria-label="Minimize chatbot"
            >
              -
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-blue-50/60 to-white space-y-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line shadow-sm ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-primary-600 to-blue-600 text-white'
                      : 'bg-white border border-gray-200 text-gray-800'
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-blue-100 bg-white">
            {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                className="flex-1 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                placeholder="Describe your symptoms..."
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={isSending || !token}
              />
              <button
                type="submit"
                className="bg-gradient-to-r from-primary-600 to-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-primary-700 hover:to-blue-700 disabled:opacity-60"
                disabled={isSending || !token || !input.trim()}
              >
                {isSending ? '...' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-full px-6 py-3.5 shadow-[0_14px_35px_-12px_rgba(37,99,235,0.75)] hover:from-primary-700 hover:to-blue-700 transition-all duration-200 flex items-center gap-2"
          aria-label="Open chatbot"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-green-300" />
          <span className="text-sm font-semibold tracking-wide">Chatbot</span>
        </button>
      )}
    </div>
  );
};

export default MedicalChatbot;
