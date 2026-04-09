import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Chat = ({ appointmentId, currentUser, otherUser }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch chat history
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointmentId}/messages`, {
          headers: {
            'Authorization': `Bearer ${currentUser.token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          setMessages(data.data || []);
        }
      } catch (e) {
        // ignore
      }
      setLoading(false);
    };
    if (appointmentId && currentUser?.token) fetchHistory();
  }, [appointmentId, currentUser?.token]);

  // Socket.IO setup
  useEffect(() => {
    if (!appointmentId || !currentUser?._id) return;
    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = socket;
    socket.emit('joinRoom', { appointmentId });
    socket.on('receiveMessage', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });
    return () => {
      socket.disconnect();
    };
  }, [appointmentId, currentUser?._id]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const msg = {
      appointmentId,
      sender: currentUser._id,
      receiver: otherUser._id,
      content: input.trim(),
    };
    socketRef.current.emit('sendMessage', msg);
    setInput('');
  };

  return (
    <div className="flex flex-col h-96 w-full max-w-md border rounded-lg bg-white shadow-lg">
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading ? (
          <div className="text-center text-gray-400">Loading chat...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-400">No messages yet.</div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id || Math.random()}
              className={`flex ${msg.sender === currentUser._id ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`px-3 py-2 rounded-lg max-w-xs break-words ${msg.sender === currentUser._id ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-900'}`}>
                {msg.content}
                <div className="text-xs text-right mt-1 opacity-60">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSend} className="flex border-t p-2">
        <input
          className="flex-1 px-3 py-2 border rounded-l focus:outline-none"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded-r hover:bg-blue-600">Send</button>
      </form>
    </div>
  );
};

export default Chat;