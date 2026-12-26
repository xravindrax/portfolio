// AI Support Chat Widget for GitHub Pages
// Hosted at: https://xravindrax.github.io/portfolio/chat-widget.js
//
// To connect a deployed backend, either set before loading this script:
//   <script>window.AI_CHAT_API_URL = 'https://your-backend.example.com/channels/website/chat';</script>
// or replace DEPLOYED_API_URL below.

(function () {
    if (document.getElementById('ai-chat-widget')) return;

    // API Configuration
    const DEPLOYED_API_URL = ''; // e.g. 'https://your-backend.onrender.com/channels/website/chat'
    const LOCAL_API_URL = 'http://localhost:8000/channels/website/chat';
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    const API_URL =
        (typeof window.AI_CHAT_API_URL === 'string' && window.AI_CHAT_API_URL.trim())
            ? window.AI_CHAT_API_URL.trim()
            : (DEPLOYED_API_URL || (isLocalHost ? LOCAL_API_URL : ''));

    // Inject scoped styles (adapts to portfolio light/dark theme variables with standalone fallbacks)
    const style = document.createElement('style');
    style.id = 'ai-chat-widget-styles';
    style.textContent = `
        #ai-chat-widget {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 99999;
            font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 10px;
        }
        #ai-chat-panel {
            display: none;
            flex-direction: column;
            width: min(360px, calc(100vw - 24px));
            height: min(460px, calc(100vh - 100px));
            background: var(--bg, #ffffff);
            color: var(--ink, #111111);
            border: 1px solid var(--line, #e5e5e2);
            border-radius: 14px;
            box-shadow: 0 14px 40px rgba(0, 0, 0, 0.22);
            overflow: hidden;
        }
        #ai-chat-widget.open #ai-chat-panel {
            display: flex;
        }
        #chat-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 14px;
            background: var(--hover, #f7f7f4);
            border-bottom: 1px solid var(--line, #e5e5e2);
            cursor: pointer;
            user-select: none;
        }
        #chat-header h3 {
            margin: 0;
            font-size: 14.5px;
            font-weight: 600;
            color: var(--ink, #111111);
            display: flex;
            align-items: center;
            gap: 8px;
        }
        #chat-header .chat-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--accent, #2d6a4f);
            flex-shrink: 0;
        }
        #chat-toggle {
            background: none;
            border: none;
            font-size: 22px;
            line-height: 1;
            cursor: pointer;
            color: var(--meta, #6d6d6d);
            padding: 2px 6px;
            border-radius: 6px;
        }
        #chat-toggle:hover {
            color: var(--ink, #111111);
            background: var(--line, #e5e5e2);
        }
        #chat-messages {
            flex: 1;
            padding: 14px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 10px;
            background: var(--bg, #ffffff);
        }
        .chat-msg {
            max-width: 82%;
            padding: 9px 12px;
            border-radius: 12px;
            font-size: 13.5px;
            line-height: 1.45;
            word-wrap: break-word;
            white-space: pre-wrap;
        }
        .chat-msg.user {
            align-self: flex-end;
            background: var(--accent, #2d6a4f);
            color: #ffffff;
            border-bottom-right-radius: 4px;
        }
        .chat-msg.assistant {
            align-self: flex-start;
            background: var(--hover, #f7f7f4);
            color: var(--ink, #111111);
            border: 1px solid var(--line, #e5e5e2);
            border-bottom-left-radius: 4px;
        }
        .chat-msg .chat-sender {
            display: block;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            opacity: 0.78;
            margin-bottom: 3px;
        }
        .chat-msg .chat-sources {
            display: block;
            margin-top: 6px;
            font-size: 11.5px;
            color: var(--meta, #6d6d6d);
        }
        .chat-msg.typing {
            font-style: italic;
            color: var(--meta, #6d6d6d);
        }
        #chat-input-row {
            display: flex;
            gap: 8px;
            padding: 10px;
            border-top: 1px solid var(--line, #e5e5e2);
            background: var(--hover, #f7f7f4);
            box-sizing: border-box;
        }
        #chat-input {
            flex: 1;
            min-width: 0;
            padding: 9px 11px;
            border: 1px solid var(--line, #e5e5e2);
            border-radius: 8px;
            background: var(--bg, #ffffff);
            color: var(--ink, #111111);
            font-size: 13.5px;
            font-family: inherit;
            outline: none;
        }
        #chat-input:focus {
            border-color: var(--accent, #2d6a4f);
        }
        #chat-send {
            background: var(--accent, #2d6a4f);
            color: #ffffff;
            border: none;
            padding: 0 16px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 13.5px;
            font-weight: 600;
            transition: opacity 0.2s;
            flex-shrink: 0;
        }
        #chat-send:disabled {
            opacity: 0.55;
            cursor: not-allowed;
        }
        #chat-launcher {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 11px 18px;
            background: var(--accent, #2d6a4f);
            color: #0b1912;
            border: none;
            border-radius: 999px;
            font-family: inherit;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
            transition: transform 0.2s ease, opacity 0.2s ease;
        }
        html:not([data-theme="dark"]) #chat-launcher {
            color: #ffffff;
        }
        html[data-theme="dark"] .chat-msg.user,
        html[data-theme="dark"] #chat-send {
            color: #0b1912;
        }
        #chat-launcher:hover {
            transform: translateY(-2px);
        }
        #ai-chat-widget.open #chat-launcher {
            display: none;
        }
        @media (max-width: 480px) {
            #ai-chat-widget {
                bottom: 12px;
                right: 12px;
            }
        }
    `;
    document.head.appendChild(style);

    // Build widget DOM
    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'ai-chat-widget';
    widgetContainer.innerHTML = `
        <div id="ai-chat-panel" role="dialog" aria-label="AI Support Assistant">
            <div id="chat-header" title="Minimize chat">
                <h3><span class="chat-dot"></span>AI Support Assistant</h3>
                <button id="chat-toggle" type="button" aria-label="Minimize chat">&minus;</button>
            </div>
            <div id="chat-messages"></div>
            <form id="chat-input-row">
                <input id="chat-input" type="text" placeholder="Ask me anything..." autocomplete="off" />
                <button id="chat-send" type="submit">Send</button>
            </form>
        </div>
        <button id="chat-launcher" type="button" aria-label="Open AI Support Assistant">
            <span>Chat</span>
        </button>
    `;

    // Chat state
    function getOrCreateSessionId() {
        const fallback = 'session_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
        try {
            let id = sessionStorage.getItem('ai_chat_session');
            if (!id) {
                id = fallback;
                sessionStorage.setItem('ai_chat_session', id);
            }
            return id;
        } catch (e) {
            return fallback;
        }
    }

    const sessionId = getOrCreateSessionId();
    let conversationId = null;
    let loading = false;
    let welcomeShown = false;

    function formatSource(source) {
        if (typeof source === 'string') return source;
        if (source && typeof source === 'object') {
            return source.title || source.name || source.source || source.url || '';
        }
        return '';
    }

    function addMessage(sender, text, sources = []) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'chat-msg ' + (sender === 'user' ? 'user' : 'assistant');

        const label = document.createElement('span');
        label.className = 'chat-sender';
        label.textContent = sender === 'user' ? 'You' : 'Assistant';
        msg.appendChild(label);

        const body = document.createElement('span');
        body.textContent = String(text ?? '');
        msg.appendChild(body);

        if (sender !== 'user' && Array.isArray(sources) && sources.length > 0) {
            const labels = sources.map(formatSource).filter(Boolean);
            if (labels.length > 0) {
                const src = document.createElement('small');
                src.className = 'chat-sources';
                src.textContent = 'Sources: ' + labels.join(', ');
                msg.appendChild(src);
            }
        }

        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    }

    function setLoading(state) {
        loading = state;
        const sendBtn = document.getElementById('chat-send');
        const container = document.getElementById('chat-messages');
        const existing = document.getElementById('typing-indicator');

        if (sendBtn) sendBtn.disabled = state;

        if (state && !existing) {
            const typing = document.createElement('div');
            typing.id = 'typing-indicator';
            typing.className = 'chat-msg assistant typing';
            typing.textContent = 'Typing...';
            container.appendChild(typing);
            container.scrollTop = container.scrollHeight;
        } else if (!state && existing) {
            existing.remove();
        }
    }

    function setOpen(open) {
        widgetContainer.classList.toggle('open', open);
        if (open) {
            if (!welcomeShown) {
                welcomeShown = true;
                addMessage('assistant', 'Welcome! How can I help you today?');
            }
            const input = document.getElementById('chat-input');
            if (input) input.focus();
        }
    }

    async function sendMessage(event) {
        if (event) event.preventDefault();
        if (loading) return;

        const input = document.getElementById('chat-input');
        const text = input.value.trim();
        if (!text) return;

        input.value = '';
        setOpen(true);
        addMessage('user', text);

        if (!API_URL) {
            addMessage(
                'assistant',
                'The AI assistant backend is not configured yet for this site. Please email ravindra.geeks@gmail.com to get in touch.'
            );
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    display_name: 'Website Visitor',
                    email: '',
                    message: text
                })
            });

            if (!response.ok) {
                throw new Error('Server error: ' + response.status);
            }

            const data = await response.json();
            setLoading(false);

            addMessage('assistant', data.reply || 'No reply received.', data.sources || []);

            if (data.escalated) {
                addMessage(
                    'assistant',
                    'Your message has been escalated to a human agent. Someone will contact you soon.'
                );
            }

            if (data.conversation_id) {
                conversationId = data.conversation_id;
            }
        } catch (error) {
            setLoading(false);
            console.error('Chat error:', error);
            addMessage(
                'assistant',
                "Sorry, I can't reach the AI assistant right now. Please try again later or email ravindra.geeks@gmail.com."
            );
        }
    }

    function mount() {
        document.body.appendChild(widgetContainer);

        document.getElementById('chat-launcher').addEventListener('click', function () {
            setOpen(true);
        });
        document.getElementById('chat-header').addEventListener('click', function () {
            setOpen(false);
        });
        document.getElementById('chat-toggle').addEventListener('click', function (e) {
            e.stopPropagation();
            setOpen(false);
        });
        document.getElementById('chat-input-row').addEventListener('submit', sendMessage);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
