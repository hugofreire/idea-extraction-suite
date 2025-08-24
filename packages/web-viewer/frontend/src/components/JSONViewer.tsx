import React, { useState } from 'react';

interface JSONViewerProps {
  data: any;
  title: string;
  className?: string;
  collapsible?: boolean;
  maxHeight?: string;
}

export default function JSONViewer({ 
  data, 
  title, 
  className = '', 
  collapsible = true, 
  maxHeight = '400px' 
}: JSONViewerProps) {
  const [isCollapsed, setIsCollapsed] = useState(collapsible);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const renderValue = (value: any, _key?: string | number, depth: number = 0): React.ReactNode => {
    if (value === null) {
      return <span style={{ color: '#ea4335' }}>null</span>;
    }
    
    if (value === undefined) {
      return <span style={{ color: '#ea4335' }}>undefined</span>;
    }
    
    if (typeof value === 'boolean') {
      return <span style={{ color: '#1a73e8' }}>{value.toString()}</span>;
    }
    
    if (typeof value === 'number') {
      return <span style={{ color: '#137333' }}>{value}</span>;
    }
    
    if (typeof value === 'string') {
      return <span style={{ color: '#d93025' }}>"{value}"</span>;
    }
    
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return <span style={{ color: '#5f6368' }}>[]</span>;
      }
      
      return (
        <div>
          <span style={{ color: '#5f6368' }}>[</span>
          <div style={{ paddingLeft: '20px' }}>
            {value.map((item, index) => (
              <div key={index} style={{ marginBottom: '2px' }}>
                <span style={{ color: '#5f6368', marginRight: '8px' }}>{index}:</span>
                {renderValue(item, index, depth + 1)}
                {index < value.length - 1 && <span style={{ color: '#5f6368' }}>,</span>}
              </div>
            ))}
          </div>
          <span style={{ color: '#5f6368' }}>]</span>
        </div>
      );
    }
    
    if (typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length === 0) {
        return <span style={{ color: '#5f6368' }}>{'{}'}</span>;
      }
      
      return (
        <div>
          <span style={{ color: '#5f6368' }}>{'{'}</span>
          <div style={{ paddingLeft: '20px' }}>
            {keys.map((objKey, index) => (
              <div key={objKey} style={{ marginBottom: '2px' }}>
                <span style={{ color: '#137333', marginRight: '8px' }}>"{objKey}":</span>
                {renderValue(value[objKey], objKey, depth + 1)}
                {index < keys.length - 1 && <span style={{ color: '#5f6368' }}>,</span>}
              </div>
            ))}
          </div>
          <span style={{ color: '#5f6368' }}>{'}'}</span>
        </div>
      );
    }
    
    return <span>{String(value)}</span>;
  };

  return (
    <div className={`card ${className}`} style={{ padding: '16px' }}>
      <div className="flex justify-between items-center mb-3">
        <h3 style={{ 
          color: '#202124', 
          fontSize: '16px', 
          fontWeight: 'bold',
          margin: 0
        }}>
          {title}
        </h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            style={{
              background: copied ? '#34a853' : '#f8f9fa',
              color: copied ? '#fff' : '#5f6368',
              border: '1px solid #dadce0',
              borderRadius: '4px',
              padding: '4px 8px',
              fontSize: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {copied ? '✓ Copied' : '📋 Copy'}
          </button>
          {collapsible && (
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
              {isCollapsed ? '▼ Expand' : '▲ Collapse'}
            </button>
          )}
        </div>
      </div>
      
      {!isCollapsed && (
        <div 
          style={{
            fontFamily: 'Consolas, Monaco, "Lucida Console", monospace',
            fontSize: '12px',
            backgroundColor: '#f8f9fa',
            padding: '16px',
            borderRadius: '6px',
            border: '1px solid #e8eaed',
            maxHeight: maxHeight,
            overflowY: 'auto',
            lineHeight: '1.4'
          }}
        >
          {renderValue(data)}
        </div>
      )}
      
      {isCollapsed && (
        <div style={{
          fontSize: '12px',
          color: '#5f6368',
          fontStyle: 'italic'
        }}>
          Click expand to view JSON data
        </div>
      )}
    </div>
  );
}