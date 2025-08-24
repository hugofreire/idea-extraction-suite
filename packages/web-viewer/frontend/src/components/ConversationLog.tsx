import { useState } from 'react';

interface ConversationEntry {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
}

interface ConversationLogProps {
  messages: ConversationEntry[];
  className?: string;
  maxHeight?: string;
}

export default function ConversationLog({ 
  messages, 
  className = '', 
  maxHeight = '500px' 
}: ConversationLogProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'user': return '👤';
      case 'assistant': return '🤖';
      case 'tool': return '🔧';
      default: return '💬';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'user': return '#1a73e8';
      case 'assistant': return '#34a853';
      case 'tool': return '#fbbc04';
      default: return '#5f6368';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return timestamp;
    }
  };

  const truncateContent = (content: string, maxLength: number = 200) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  if (!messages || messages.length === 0) {
    return (
      <div className={`card ${className}`} style={{ padding: '16px' }}>
        <h3 style={{ 
          color: '#202124', 
          fontSize: '16px', 
          fontWeight: 'bold',
          marginBottom: '16px'
        }}>
          Conversation Log
        </h3>
        <div style={{
          textAlign: 'center',
          padding: '24px',
          color: '#5f6368',
          fontStyle: 'italic'
        }}>
          No conversation log available
        </div>
      </div>
    );
  }

  return (
    <div className={`card ${className}`} style={{ padding: '16px' }}>
      <div className="flex justify-between items-center mb-3">
        <h3 style={{ 
          color: '#202124', 
          fontSize: '16px', 
          fontWeight: 'bold',
          margin: 0
        }}>
          Conversation Log ({messages.length} messages)
        </h3>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          style={{
            background: '#f8f9fa',
            color: '#5f6368',
            border: '1px solid #dadce0',
            borderRadius: '4px',
            padding: '4px 8px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          {isCollapsed ? '▼ Show Log' : '▲ Hide Log'}
        </button>
      </div>

      {!isCollapsed && (
        <div 
          style={{
            maxHeight: maxHeight,
            overflowY: 'auto',
            border: '1px solid #e8eaed',
            borderRadius: '6px',
            backgroundColor: '#fafafa'
          }}
        >
          {messages.map((message, index) => (
            <div 
              key={index}
              style={{
                padding: '12px 16px',
                borderBottom: index < messages.length - 1 ? '1px solid #e8eaed' : 'none',
                backgroundColor: index % 2 === 0 ? '#fff' : '#fafafa'
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span style={{ fontSize: '16px' }}>
                    {getRoleIcon(message.role)}
                  </span>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: getRoleColor(message.role),
                    textTransform: 'uppercase'
                  }}>
                    {message.role}
                  </span>
                </div>
                <span style={{
                  fontSize: '11px',
                  color: '#5f6368'
                }}>
                  {formatTimestamp(message.timestamp)}
                </span>
              </div>
              
              <div style={{
                fontSize: '13px',
                color: '#202124',
                lineHeight: '1.4',
                whiteSpace: 'pre-wrap',
                fontFamily: message.role === 'tool' ? 'Consolas, Monaco, monospace' : 'inherit',
                backgroundColor: message.role === 'tool' ? '#f1f3f4' : 'transparent',
                padding: message.role === 'tool' ? '8px' : '0',
                borderRadius: message.role === 'tool' ? '4px' : '0',
                maxHeight: '150px',
                overflowY: 'auto'
              }}>
                {truncateContent(message.content)}
              </div>
            </div>
          ))}
        </div>
      )}

      {isCollapsed && (
        <div style={{
          fontSize: '12px',
          color: '#5f6368',
          fontStyle: 'italic',
          textAlign: 'center',
          padding: '8px'
        }}>
          Click "Show Log" to view the evaluation conversation
        </div>
      )}
    </div>
  );
}