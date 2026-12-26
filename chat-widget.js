// AI Support Chat Widget for GitHub Pages
// Hosted at: https://xravindrax.github.io/portfolio/chat-widget.js
//
// Reads the portfolio DOM directly so answers always stay in sync with index.html.
// If a live backend URL is configured via window.AI_CHAT_API_URL or DEPLOYED_API_URL,
// it uses the backend first and falls back to the built-in portfolio assistant.

(function () {
    if (document.getElementById('ai-chat-widget')) return;

    // API Configuration (optional remote backend)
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
            font-family: "Poppins", "Helvetica Neue", Arial, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 10px;
        }
        #ai-chat-panel {
            display: none;
            flex-direction: column;
            width: min(360px, calc(100vw - 24px));
            height: min(480px, calc(100vh - 100px));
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
            min-width: 44px;
            min-height: 44px;
            border-radius: 6px;
        }
        #ai-chat-widget :focus-visible {
            outline: 2px solid var(--accent, #2d6a4f);
            outline-offset: 2px;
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
            max-width: 84%;
            padding: 9px 12px;
            border-radius: 12px;
            font-size: 13.5px;
            line-height: 1.48;
            word-wrap: break-word;
            white-space: pre-wrap;
        }
        .chat-msg.user {
            align-self: flex-end;
            background: var(--accent, #D92323);
            color: var(--on-accent, #FFFFFF);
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
        .chat-suggestions {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 2px;
        }
        .chat-chip {
            background: transparent;
            border: 1px solid var(--line, #e5e5e2);
            color: var(--ink, #111111);
            border-radius: 999px;
            padding: 5px 10px;
            font-size: 12px;
            font-family: inherit;
            cursor: pointer;
            transition: border-color 0.15s, color 0.15s;
        }
        .chat-chip:hover {
            border-color: var(--accent, #2d6a4f);
            color: var(--accent, #2d6a4f);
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
            min-height: 44px;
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
            color: var(--on-accent, #FFFFFF);
            border: none;
            min-height: 44px;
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
            min-height: 44px;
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
            color: var(--on-accent, #FFFFFF);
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
        @media (prefers-reduced-motion: reduce) {
            #ai-chat-widget *, #ai-chat-widget *::before, #ai-chat-widget *::after {
                animation-duration: .01ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: .01ms !important;
            }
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
        <div id="ai-chat-panel" role="dialog" aria-label="AI Portfolio Assistant">
            <div id="chat-header" title="Minimize chat">
                <h3><span class="chat-dot"></span>Portfolio Assistant</h3>
                <button id="chat-toggle" type="button" aria-label="Minimize chat">&minus;</button>
            </div>
            <div id="chat-messages"></div>
            <form id="chat-input-row">
                <input id="chat-input" type="text" placeholder="Ask about Ravindra's profile..." aria-label="Ask about Ravindra's profile" autocomplete="off" />
                <button id="chat-send" type="submit" aria-label="Send message">Send</button>
            </form>
        </div>
        <button id="chat-launcher" type="button" aria-label="Open AI Portfolio Assistant" aria-expanded="false" aria-controls="ai-chat-panel">
            <span>Ask AI</span>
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

    // Scrape live profile data from the portfolio DOM
    function getProfileData() {
        const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

        const bio = text(document.querySelector('.hero .lead')) ||
            'MCA graduate with hands-on experience in Django web development and IT support — Python, troubleshooting and web applications. Currently working as a Process Associate at the Tea Board of India.';

        const openToWork = !!document.querySelector('.s-otw');

        const experience = Array.from(document.querySelectorAll('#work .x-row')).map((row) => ({
            year: text(row.querySelector('.x-year')),
            role: text(row.querySelector('.x-role')),
            note: text(row.querySelector('.x-note')),
            href: row.getAttribute('href') || ''
        }));

        const projects = Array.from(document.querySelectorAll('#projects .pcard')).map((card) => ({
            kind: text(card.querySelector('.pkind')),
            title: text(card.querySelector('.ptitle')),
            desc: text(card.querySelector('.pdesc')),
            tags: Array.from(card.querySelectorAll('.ptag')).map((t) => text(t)),
            href: card.getAttribute('href') || '',
            soon: card.classList.contains('soon')
        }));

        const eduCols = document.querySelectorAll('#education .grid2 > div');
        const education = eduCols[0]
            ? Array.from(eduCols[0].querySelectorAll('.list-row')).map((r) => ({
                  title: text(r.querySelector('.lt')),
                  place: text(r.querySelector('.ls')),
                  date: text(r.querySelector('.ld'))
              }))
            : [];
        const certifications = eduCols[1]
            ? Array.from(eduCols[1].querySelectorAll('.list-row')).map((r) => ({
                  title: text(r.querySelector('.lt')),
                  issuer: text(r.querySelector('.ls')),
                  date: text(r.querySelector('.ld'))
              }))
            : [];

        const skills = Array.from(document.querySelectorAll('#skills .skill-chip')).map((s) => text(s));

        const mailEl = document.querySelector('#contact .big-mail');
        const phoneEl = document.querySelector('#contact a[href^="tel:"]');
        const linkedinEl = document.querySelector('#contact a[href*="linkedin"]');
        const githubEl = document.querySelector('a[href*="github.com/xravindrax"]');
        const locEl = document.querySelector('#contact .loc');

        return {
            name: 'Ravindra Priyadarshi',
            bio,
            openToWork,
            location: text(locEl) || 'New Delhi / Lucknow, India',
            experience,
            projects,
            education,
            certifications,
            skills,
            email: text(mailEl) || 'ravindra.geeks@gmail.com',
            phone: text(phoneEl) || '+91 77088 07748',
            linkedin: linkedinEl ? linkedinEl.getAttribute('href') : 'https://in.linkedin.com/in/xravindrax',
            github: githubEl ? githubEl.getAttribute('href') : 'https://github.com/xravindrax',
            resume: 'resume.pdf'
        };
    }

    function answerFromPortfolio(rawQuery) {
        const p = getProfileData();
        const q = rawQuery.toLowerCase().trim();
        const has = (patterns) => patterns.some((re) => re.test(q));

        // Greetings
        if (/^(hi|hello|hey|hii+|namaste|hola|yo|good\s*(morning|afternoon|evening))\b[!.?]*$/i.test(q)) {
            return {
                reply: `Hi! I'm ${p.name}'s portfolio assistant.\nAsk me anything about his experience, projects, skills, education, certifications, or contact details.`,
                sources: ['Portfolio']
            };
        }

        // Thanks / goodbye
        if (has([/\bthank(s| you)\b/, /\bbye\b/, /\bgoodbye\b/, /\bsee ya\b/])) {
            return {
                reply: `You're welcome! Feel free to reach out to Ravindra at ${p.email} or connect on LinkedIn.`,
                sources: ['Contact']
            };
        }

        // Contact / Hire / Resume / Socials / Location
        if (has([/\bcontact\b/, /\bemail\b/, /\bmail\b/, /\bphone\b/, /\bcall\b/, /\bnumber\b/, /\bwhatsapp\b/, /\blinkedin\b/, /\bgithub\b/, /\bresume\b/, /\bcv\b/, /\bhire\b/, /\breach\b/, /\blocation\b/, /\bwhere\b/, /\bcity\b/, /\bdelhi\b/, /\blucknow\b/, /\bkolkata\b/])) {
            return {
                reply:
                    `Here's how to reach ${p.name}:\n` +
                    `• Email: ${p.email}\n` +
                    `• Phone: ${p.phone}\n` +
                    `• Location: ${p.location}\n` +
                    `• LinkedIn: ${p.linkedin}\n` +
                    `• GitHub: ${p.github}\n` +
                    `• Resume: resume.pdf (top bar / footer link)\n` +
                    (p.openToWork ? `\nStatus: Currently open to work!` : ''),
                sources: ['Contact']
            };
        }

        // Experience / Work / Job / Career
        if (has([/\bexperience\b/, /\bwork\b/, /\bjob\b/, /\bcareer\b/, /\bcompany\b/, /\bcompanies\b/, /\btea board\b/, /\bmed\s*\+?\s*plus\b/, /\bdigipodium\b/, /\bintern\b/, /\bprocess associate\b/, /\bit specialist\b/, /\bcurrently\b/])) {
            const lines = p.experience.map(
                (e) => `• ${e.role} (${e.year})\n  ${e.note}`
            );
            return {
                reply:
                    `${p.name}'s work experience:\n\n` +
                    lines.join('\n\n') +
                    (p.openToWork ? `\n\nHe is also currently open to new opportunities.` : ''),
                sources: ['01 Experience']
            };
        }

        // Projects
        if (has([/\bproject/, /\bportfolio\b/, /\bbuilt\b/, /\bstatic site\b/, /\bspotify\b/, /\bhelmet\b/, /\bbluetooth\b/, /\barduino\b/, /\ba\.?k\.?\b/, /\bindustrial\b/, /\bwork sample/])) {
            const active = p.projects.filter((pr) => !pr.soon);
            const lines = active.map((pr, idx) => {
                const tags = pr.tags.length ? ` [${pr.tags.join(', ')}]` : '';
                const link = pr.href && !pr.href.startsWith('#') ? `\n  Link: ${pr.href}` : '';
                return `${idx + 1}. ${pr.title}${tags}\n   ${pr.desc}${link}`;
            });
            return {
                reply: `Selected projects by ${p.name}:\n\n` + lines.join('\n\n'),
                sources: ['02 Selected projects']
            };
        }

        // Education & Certifications
        if (has([/\beducation\b/, /\bdegree\b/, /\bcollege\b/, /\buniversity\b/, /\bmca\b/, /\bbca\b/, /\b12th\b/, /\b10th\b/, /\bschool\b/, /\bqualif/, /\bcertif/, /\bneuralhack\b/, /\bbbd/, /\bintegral\b/, /\bkendriya\b/])) {
            const eduLines = p.education.map((ed) => `• ${ed.title} — ${ed.place} (${ed.date})`);
            const certLines = p.certifications.map((c) => `• ${c.title} — ${c.issuer} (${c.date})`);
            return {
                reply:
                    `Education:\n${eduLines.join('\n')}` +
                    (certLines.length ? `\n\nCertifications:\n${certLines.join('\n')}` : ''),
                sources: ['03 Education & certifications']
            };
        }

        // Skills / Tech stack / Specific skill check
        if (has([/\bskill/, /\bstack\b/, /\btech\b/, /\btool/, /\blanguage/, /\bknow\b/, /\bpython\b/, /\bdjango\b/, /\bfigma\b/, /\bphotoshop\b/, /\bdocker\b/, /\bgit\b/, /\bnode\b/, /\bghidra\b/, /\bida\b/, /\bhopper\b/, /\btroubleshoot/, /\bhardware\b/, /\bsupport\b/, /\breverse/])) {
            const tokens = q.replace(/[^a-z0-9+#.\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 2);
            const stop = new Set(['what', 'are', 'his', 'your', 'the', 'does', 'know', 'have', 'skills', 'skill', 'tech', 'stack', 'tools', 'with', 'and', 'for', 'about', 'can', 'ravindra']);
            const queryTerms = tokens.filter((t) => !stop.has(t));
            const matched = p.skills.filter((s) =>
                queryTerms.some((t) => s.toLowerCase().includes(t))
            );

            if (matched.length > 0 && matched.length < p.skills.length) {
                return {
                    reply: `Yes! Matching skills on ${p.name}'s profile:\n• ${matched.join('\n• ')}\n\nFull skill list (${p.skills.length} total): ${p.skills.join(', ')}.`,
                    sources: ['04 Skills']
                };
            }

            return {
                reply: `${p.name}'s skills (${p.skills.length}):\n${p.skills.join(', ')}.`,
                sources: ['04 Skills']
            };
        }

        // About / Who is Ravindra / Summary / Open to work
        if (has([/\bwho\b/, /\babout\b/, /\bravindra\b/, /\bintro\b/, /\bsummary\b/, /\bbio\b/, /\bprofile\b/, /\bopen to work\b/, /\bavailab/])) {
            return {
                reply:
                    `${p.name} (${p.location})\n${p.bio}\n\n` +
                    `• Education: MCA (BBDU '22), BCA (Integral University '20)\n` +
                    `• Current Role: Process Associate at Tea Board of India\n` +
                    `• Status: ${p.openToWork ? 'Open to work' : 'Employed'}\n` +
                    `• Contact: ${p.email}`,
                sources: ['Hero', '01 Experience', '03 Education']
            };
        }

        // Keyword search fallback across all sections
        const words = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 3);
        const hits = [];

        p.experience.forEach((e) => {
            const hay = `${e.role} ${e.note} ${e.year}`.toLowerCase();
            if (words.some((w) => hay.includes(w))) hits.push(`Experience: ${e.role} (${e.year}) — ${e.note}`);
        });
        p.projects.forEach((pr) => {
            const hay = `${pr.title} ${pr.desc} ${pr.tags.join(' ')}`.toLowerCase();
            if (words.some((w) => hay.includes(w))) hits.push(`Project: ${pr.title} — ${pr.desc}`);
        });
        p.education.forEach((ed) => {
            const hay = `${ed.title} ${ed.place} ${ed.date}`.toLowerCase();
            if (words.some((w) => hay.includes(w))) hits.push(`Education: ${ed.title}, ${ed.place} (${ed.date})`);
        });
        p.certifications.forEach((c) => {
            const hay = `${c.title} ${c.issuer} ${c.date}`.toLowerCase();
            if (words.some((w) => hay.includes(w))) hits.push(`Certification: ${c.title} (${c.date})`);
        });
        const skillHits = p.skills.filter((s) => words.some((w) => s.toLowerCase().includes(w)));
        if (skillHits.length) hits.push(`Skills: ${skillHits.join(', ')}`);

        if (hits.length > 0) {
            return {
                reply: `Here's what I found in ${p.name}'s profile:\n\n• ${hits.join('\n• ')}`,
                sources: ['Portfolio']
            };
        }

        return {
            reply:
                `I can answer questions about ${p.name}'s:\n` +
                `• Experience (Tea Board of India, MED+PLUS Ltd., Digipodium Ltd.)\n` +
                `• Projects (Django Static Site Generator, Spotify Clone, Bluetooth Helmet, A.K. Industrial)\n` +
                `• Skills (Python, Django, IT Support, Reverse Engineering, Docker, Figma...)\n` +
                `• Education & Certifications (MCA, BCA, Django 'A' grade)\n` +
                `• Contact & Resume (${p.email})\n\n` +
                `Try asking something like "What are his skills?" or "Tell me about his experience."`,
            sources: ['Portfolio']
        };
    }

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
                src.textContent = 'Section: ' + labels.join(', ');
                msg.appendChild(src);
            }
        }

        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    }

    function addSuggestions() {
        const container = document.getElementById('chat-messages');
        const wrap = document.createElement('div');
        wrap.className = 'chat-suggestions';
        ['About Ravindra', 'Experience', 'Projects', 'Skills', 'Education', 'Contact'].forEach((topic) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'chat-chip';
            btn.textContent = topic;
            btn.addEventListener('click', function () {
                const input = document.getElementById('chat-input');
                input.value = topic;
                sendMessage();
            });
            wrap.appendChild(btn);
        });
        container.appendChild(wrap);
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
            typing.textContent = 'Thinking...';
            container.appendChild(typing);
            container.scrollTop = container.scrollHeight;
        } else if (!state && existing) {
            existing.remove();
        }
    }

    function setOpen(open) {
        widgetContainer.classList.toggle('open', open);
        const launcher = document.getElementById('chat-launcher');
        if (launcher) launcher.setAttribute('aria-expanded', String(open));
        if (open) {
            if (!welcomeShown) {
                welcomeShown = true;
                addMessage('assistant', "Hi! I'm Ravindra's portfolio assistant. Ask me anything about his profile, projects, skills, or experience.");
                addSuggestions();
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
            const localAnswer = answerFromPortfolio(text);
            addMessage('assistant', localAnswer.reply, localAnswer.sources);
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
            const fallbackAnswer = answerFromPortfolio(text);
            addMessage('assistant', fallbackAnswer.reply, fallbackAnswer.sources);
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
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && widgetContainer.classList.contains('open')) {
                setOpen(false);
                document.getElementById('chat-launcher').focus();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
