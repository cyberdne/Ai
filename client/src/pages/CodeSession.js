import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Editor } from '@monaco-editor/react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiSend, FiArrowLeft, FiCpu } from 'react-icons/fi';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import 'highlight.js/styles/vs2015.css';

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(str, { language: lang }).value;
      } catch (__) {}
    }
    return ''; // use external default escaping
  }
});

const CodeSession = () => {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [message, setMessage] = useState('');
  const [aiProvider, setAiProvider] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [editorLanguage, setEditorLanguage] = useState('javascript');
  const [editorContent, setEditorContent] = useState('// Your code here');
  const messagesEndRef = useRef(null);
  
  useEffect(() => {
    fetchSession();
  }, [id]);
  
  useEffect(() => {
    scrollToBottom();
  }, [session]);
  
  const fetchSession = async () => {
    try {
      setIsLoading(true);
      
      const res = await axios.get(`/api/code/session/${id}`);
      
      setSession(res.data.data);
      setAiProvider(res.data.data.aiProvider);
      setEditorLanguage(res.data.data.language);
      
      // Check if there's any code in the latest message
      if (res.data.data.messages && res.data.data.messages.length > 0) {
        const lastAssistantMessage = [...res.data.data.messages]
          .reverse()
          .find(msg => msg.role === 'assistant');
        
        if (lastAssistantMessage) {
          // Try to extract code blocks from the message
          const codeBlockRegex = /```(?:(\w+))?\n([\s\S]*?)```/g;
          let match;
          let lastCodeBlock = '';
          
          while ((match = codeBlockRegex.exec(lastAssistantMessage.content)) !== null) {
            const [, lang, code] = match;
            if (!lang || lang === res.data.data.language) {
              lastCodeBlock = code;
            }
          }
          
          if (lastCodeBlock) {
            setEditorContent(lastCodeBlock);
          }
        }
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching session:', error);
      toast.error('Failed to load session');
      setIsLoading(false);
    }
  };
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!message.trim() && !editorContent.trim()) {
      toast.error('Please enter a message or code');
      return;
    }
    
    try {
      setIsSending(true);
      
      // If there's code in the editor, include it in the message
      let finalMessage = message;
      if (editorContent.trim()) {
        finalMessage += finalMessage.trim() ? '\n\n' : '';
        finalMessage += `\`\`\`${editorLanguage}\n${editorContent}\n\`\`\``;
      }
      
      // Add user message to session locally (for immediate UI update)
      setSession(prev => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            role: 'user',
            content: finalMessage,
            timestamp: new Date().toISOString()
          }
        ]
      }));
      
      // Clear input
      setMessage('');
      
      // Send message to API
      const res = await axios.post(`/api/code/session/${id}/message`, {
        message: finalMessage
      });
      
      if (res.data.success) {
        // Add AI response to session
        setSession(prev => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              role: 'assistant',
              content: res.data.data.message,
              timestamp: new Date().toISOString()
            }
          ],
          tokensUsed: (prev.tokensUsed || 0) + res.data.data.tokensUsed
        }));
        
        // Try to extract code from the AI's response
        const codeBlockRegex = /```(?:(\w+))?\n([\s\S]*?)```/g;
        let match;
        let lastCodeBlock = '';
        
        while ((match = codeBlockRegex.exec(res.data.data.message)) !== null) {
          const [, lang, code] = match;
          if (!lang || lang === editorLanguage) {
            lastCodeBlock = code;
          }
        }
        
        // If code was found, update the editor
        if (lastCodeBlock) {
          setEditorContent(lastCodeBlock);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(error.response?.data?.message || 'Failed to send message');
      
      // Remove the pending user message
      setSession(prev => ({
        ...prev,
        messages: prev.messages.slice(0, -1)
      }));
    } finally {
      setIsSending(false);
    }
  };
  
  const renderMessage = (msg, index) => {
    const isUser = msg.role === 'user';
    const isSystem = msg.role === 'system';
    
    // Skip system messages
    if (isSystem) return null;
    
    const content = md.render(msg.content);
    
    return (
      <div
        key={index}
        className={`mb-4 ${isUser ? 'ml-8' : 'mr-8'}`}
      >
        <div className={`flex items-start ${isUser ? 'justify-end' : ''}`}>
          {!isUser && (
            <div className="avatar placeholder mr-2 mt-1">
              <div className="bg-blue-600 text-white rounded-full w-8">
                <span><FiCpu /></span>
              </div>
            </div>
          )}
          <div
            className={`px-4 py-3 rounded-lg ${
              isUser
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-800'
            } chat-message`}
          >
            <div 
              className="markdown prose"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </div>
          {isUser && (
            <div className="avatar placeholder ml-2 mt-1">
              <div className="bg-gray-600 text-white rounded-full w-8">
                <span>U</span>
              </div>
            </div>
          )}
        </div>
        <div className={`text-xs text-gray-500 mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
          {new Date(msg.timestamp).toLocaleTimeString()}
        </div>
      </div>
    );
  };
  
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Loading session...</p>
      </div>
    );
  }
  
  if (!session) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-500 mb-4">Session not found</p>
        <Link
          to="/code-sessions"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <FiArrowLeft className="mr-2" />
          Back to Code Sessions
        </Link>
      </div>
    );
  }
  
  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Session header */}
      <div className="bg-white shadow-sm p-4 flex justify-between items-center">
        <div className="flex items-center">
          <Link
            to="/code-sessions"
            className="mr-4 text-gray-600 hover:text-gray-900"
          >
            <FiArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-semibold">{session.title}</h1>
            <div className="flex items-center text-sm text-gray-500">
              <span className="mr-3">
                {aiProvider?.name} • {session.model}
              </span>
              <span className="mr-3">
                Tokens: {session.tokensUsed || 0}
              </span>
              <span>
                Language: {editorLanguage}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex flex-1 overflow-hidden">
        {/* Chat area */}
        <div className="flex flex-col w-1/2 bg-white border-r">
          <div className="flex-1 overflow-y-auto p-4">
            {session.messages.map((msg, index) => renderMessage(msg, index))}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Message input */}
          <div className="p-4 border-t">
            <form onSubmit={handleSendMessage} className="flex items-center">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring focus:ring-blue-200 min-h-[80px]"
                placeholder="Enter your message or question about code..."
                disabled={isSending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.ctrlKey) {
                    handleSendMessage(e);
                  }
                }}
              ></textarea>
              <button
                type="submit"
                className={`ml-3 px-4 py-2 rounded-lg bg-blue-600 text-white ${
                  isSending ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'
                }`}
                disabled={isSending}
              >
                {isSending ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sending
                  </span>
                ) : (
                  <FiSend />
                )}
              </button>
            </form>
            <p className="text-xs text-gray-500 mt-2">
              Press Ctrl+Enter to send message
            </p>
          </div>
        </div>
        
        {/* Code editor */}
        <div className="w-1/2 flex flex-col">
          <div className="p-3 bg-gray-100 border-b flex justify-between items-center">
            <select
              value={editorLanguage}
              onChange={(e) => setEditorLanguage(e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-sm"
            >
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="csharp">C#</option>
              <option value="cpp">C++</option>
              <option value="php">PHP</option>
              <option value="ruby">Ruby</option>
              <option value="go">Go</option>
              <option value="swift">Swift</option>
              <option value="kotlin">Kotlin</option>
              <option value="rust">Rust</option>
            </select>
            <span className="text-xs text-gray-500">
              Code changes are not saved automatically
            </span>
          </div>
          <div className="flex-1">
            <Editor
              height="100%"
              language={editorLanguage}
              value={editorContent}
              onChange={(value) => setEditorContent(value)}
              theme="vs-dark"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeSession;
