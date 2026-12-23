// AI Support Chat Widget for GitHub Pages
// Hosted at: https://xravindrax.github.io/portfolio/chat-widget.js

(function() {
    // Create the chat widget container
    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'ai-chat-widget';
    widgetContainer.style.cssText = 'position:fixed;bottom:20px;right:20px;width:360px;border:1px solid #ddd;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.15);font-family:Arial,sans-serif;z-index:99999;background:#fff;';
    widgetContainer.innerHTML = `
        <div style="background:#f8f9fa;padding:15px;border-bottom:1px solid #e9ecef;cursor:pointer;display:flex;justify-content:space-between;align-items:center;border-radius:12px 12px 0 0;">
            <h3 style="margin:0;font-size:16px;color:#333;font-weight:500">AI Support Assistant</h3>
            <button id="chat-toggle" style="background:none;border:none;font-size:24px;cursor:pointer;color:#6c757d;line-height:1">&times;</button>
        </div>
        <div id="chat-content" style="display:none;height:400px;display:flex;flex-direction:column;overflow:hidden;border-radius:0 0 12px 12px;border:1px solid #ddd;border-top:none;">
            <div id="chat-messages" style="flex:1;padding:15px;overflow-y:auto;background:#f8f9fa;"></div>
            <div style="padding:10px;border-top:1px solid #e9ecef;display:flex;gap:10px;box-sizing:border-box;">
                <input id="chat-input" type="text" placeholder="Ask me anything..." style="flex:1;padding:10px;border:1px solid #ced4da;border-radius:6px;font-size:14px;outline:none">
                <button id="chat-send" style="background:#0d6efd;color:#fff;border:none;padding:0 20px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:500;transition:background 0.2s;">Send</button>
            </div>
        </div>
        <div id="chat-minimized" style="display:none;position:fixed;bottom:20px;right:20px;width:360px;padding:10px 15px;background:#0d6efd;color:#fff;border-radius:12px;cursor:pointer;z-index:10000;display:flex;justify-content:space-between;align-items:center;">
            <span>AI Support Assistant</span>
            <span style="font-size:18px;">&#x2193;</span>
        </div>
    `;
    document.body.appendChild(widgetContainer);

    // Chat state
    let sessionId = sessionStorage.getItem('ai_chat_session') || 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2,9);
    sessionStorage.setItem('ai_chat_session', sessionId);
    let conversationId = null;
    let loading = false;

    // API Configuration - UPDATE THESE URLs WHEN DEPLOYING YOUR BACKEND
    const API_URL = 'https://localhost:8000/channels/website/chat'; // Temporary for testing
    // Replace with your deployed backend URL when ready:
    // const API_URL = 'https://your-backend.onrender.com/channels/website/chat';

    // Generate unique session ID
    function getOrCreateSessionId() {
        let id = sessionStorage.getItem('ai_chat_session');
        if (!id) {
            id = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2,9);
            sessionStorage.setItem('ai_chat_session', id);
        }
        return id;
    }

    // Add message to chat
    function addMessage(sender, text, sources = []) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.style.marginBottom = '12px';
        msg.style.padding = '10px 12px';
        msg.style.borderRadius = '18px';
        msg.style.maxWidth = '80%';
        msg.style.wordWrap = 'break-word';
        msg.style.fontSize = '14px';
        msg.style.lineHeight = '1.4';

        if (sender === 'user') {
            msg.style.background = '#dcf8c6';
            msg.style.alignSelf = 'flex-end';
            msg.style.marginLeft = 'auto';
            container.appendChild(msg);
            msg.innerHTML = '<strong style="color:#212529">You:</strong><br>' + text;
        } else {
            msg.style.background = '#fff';
            msg.style.alignSelf = 'flex-start';
            msg.style.border = '1px solid #e9ecef';
            container.appendChild(msg);
            msg.innerHTML = '<strong style="color:#0d6efd">Assistant:</strong><br>' + text;
            if (sources.length > 0) {
                msg.innerHTML += '<br><small style="color:#6c757d;margin-top:4px;display:block">Sources: ' + sources.join(', ') + '</small>';
            }
        }

        container.scrollTop = container.scrollHeight;

        // Hide minimized chat and show full chat when user sends message
        document.getElementById('chat-minimized').style.display = 'none';
        document.getElementById('chat-content').style.display = 'flex';
    }

    // Show typing/loading indicator
    function showTyping() {
        if (loading) return;
        loading = true;
        const container = document.getElementById('chat-messages');
        const typing = document.createElement('div');
        typing.id = 'typing-indicator';
        typing.style.padding = '10px 12px';
        typing.style.background = '#fff';
        typing.style.alignSelf = 'flex-start';
        typing.style.border = '1px solid #e9ecef';
        typing.style.borderRadius = '18px';
        typing.innerHTML = '<em style="color:#6c757d">Typing...</em>';
        container.appendChild(typing);
        container.scrollTop = container.scrollHeight;
    }

    // Remove typing indicator
    function hideTyping() {
        loading = false;
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    }

    // Send message to AI
    async function sendMessage() {
        const input = document.getElementById('chat-input');
        const text = input.value.trim();
        if (!text) return;

        input.value = '';
        addMessage('user', text);
        showTyping();

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': window.location.origin
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    display_name: 'Website Visitor',
                    email: '',
                    message: text
                })
            });

            hideTyping();

            if (!response.ok) {
                throw new Error('Server error: ' + response.status);
            }

            const data = await response.json();
            addMessage('assistant', data.reply, data.sources);

            if (data.escalated) {
                addMessage('assistant', 'Your message has been escalated to a human agent. Someone will contact you soon.');
            }

            conversationId = data.conversation_id;
        } catch (error) {
            hideTyping();
            console.error('Chat error:', error);
            addMessage('assistant',
                "Sorry, I'm currently experiencing connectivity issues. " +
                "Please check back later or reach out through other channels.\n\n" +
                "The AI assistant endpoint is: " + API_URL
            );
        }
    }

    // Toggle chat visibility
    function toggleChat() {
        const content = document.getElementById('chat-content');
        const minimized = document.getElementById('chat-minimized');
        const toggle = document.getElementById('chat-toggle');

        if (content.style.display === 'none') {
            content.style.display = 'flex';
            minimized.style.display = 'none';
            if (!conversationId) {
                setTimeout(() => {
                    addMessage('assistant', 'Welcome! How can I help you today?');
                }, 500);
            }
        } else {
            content.style.display = 'none';
            minimized.style.display = 'flex';
        }
    }

    // Initialize event listeners
    document.addEventListener('DOMContentLoaded', function() {
        // Main toggle button
        document.getElementById('chat-toggle').addEventListener('click', toggleChat);

        // Send button
        document.getElementById('chat-send').addEventListener('click', sendMessage);

        // Input field - send on Enter
        document.getElementById('chat-input').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });

        // Show welcome when chat first opens
        document.getElementById('chat-content').addEventListener('transitionend', function() {
            if (this.style.display !== 'none' && !conversationId) {
                setTimeout(() => {
                    addMessage('assistant', 'Welcome! How can I help you today?');
                }, 300);
            }
        });
    });

})();