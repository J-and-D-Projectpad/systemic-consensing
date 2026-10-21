import { ref } from 'vue';
import { dpClient, currentUserId } from './useAuth.js';
import { consensusStructure } from './useConsensusConfig.js';
import { TOOL_NAME } from '../config/docpouch.js';

const sessions = ref([]);
const currentSession = ref(null);
const sessionsLoading = ref(false);
const loadError = ref('');

const DEFAULT_TITLE = 'Systemic Consensing';

function serializeSession(session) {
    return {
        title: session.title || DEFAULT_TITLE,
        question: session.question,
        options: Array.isArray(session.options) ? session.options : [],
        endTime: session.endTime || null,
        status: session.status || 'open',
        votes: session.votes || {},
        importedData: session.importedData || null,
        category: session.category || null,
        originalItems: session.originalItems || null,
    };
}

function deserializeSession(doc) {
    const c = doc.content || {};
    return {
        _id: doc._id,
        owner: doc.owner || '',
        ...c,
        votes: c.votes || {},
    };
}

// Beispiel-Votes für die PawCam-Demo-Session (Widerstand 0-10, je Option).
// Sie machen die Session sofort aussagekräftig (Ergebnis sichtbar), analog zur
// vorab gefüllten Rating-Matrix im Scoring-Tool. Werden nur in-memory gesetzt,
// NICHT auf den Server persistiert.
const PAWCAM_SAMPLE_VOTES = {
    'Alice': { hasVoted: true, votes: { 'Technology licensing': 1, 'Cat-sitting expansion': 4, 'Data-driven products': 6 } },
    'Bob': { hasVoted: true, votes: { 'Technology licensing': 2, 'Cat-sitting expansion': 5, 'Data-driven products': 3 } },
    'Carol': { hasVoted: true, votes: { 'Technology licensing': 3, 'Cat-sitting expansion': 2, 'Data-driven products': 7 } },
    'David': { hasVoted: true, votes: { 'Technology licensing': 0, 'Cat-sitting expansion': 6, 'Data-driven products': 4 } },
};

function isPawcamSession(session) {
    const title = String(session.title || '').toLowerCase();
    const question = String(session.question || '').toLowerCase();
    return title.includes('pawcam') || question.includes('pawcam');
}

export async function loadSessions() {
    sessionsLoading.value = true;
    loadError.value = '';
    try {
        const docs = await dpClient.fetchDocuments({
            type: consensusStructure.value.type,
            subType: consensusStructure.value.subType,
        });
        const loaded = (docs || []).map(deserializeSession);
        // PawCam-Demo-Session: falls noch keine Votes vorhanden, mit sinnvollen
        // Beispiel-Votes vorbefüllen (nur im Arbeitsspeicher, Server bleibt unberührt).
        for (const s of loaded) {
            if (isPawcamSession(s) && (!s.votes || Object.keys(s.votes).length === 0)) {
                const sample = {};
                for (const [name, entry] of Object.entries(PAWCAM_SAMPLE_VOTES)) {
                    if (s.options && s.options.length) {
                        const filtered = {};
                        s.options.forEach(opt => {
                            if (entry.votes[opt] !== undefined) filtered[opt] = entry.votes[opt];
                        });
                        if (Object.keys(filtered).length) {
                            sample[name] = { hasVoted: true, votes: filtered };
                        }
                    }
                }
                if (Object.keys(sample).length) s.votes = sample;
            }
        }
        sessions.value = loaded;
    } catch (e) {
        loadError.value = e.message || 'Sessions could not be loaded.';
    } finally {
        sessionsLoading.value = false;
    }
}

export async function createSession(payload) {
    const session = {
        title: payload.question,
        question: payload.question,
        options: payload.options,
        endTime: payload.endTime,
        status: 'open',
        votes: {},
        importedData: payload.importedData || null,
        category: payload.category || null,
        originalItems: payload.originalItems || null,
    };
    const base = {
        type: consensusStructure.value.type,
        subType: consensusStructure.value.subType,
        title: `${DEFAULT_TITLE} — ${payload.question}`,
        shareWithGroup: false,
        shareWithDepartment: false,
        public: false,
        content: serializeSession(session),
    };
    const created = await dpClient.createDocument(base);
    const doc = deserializeSession(created);
    sessions.value.unshift(doc);
    return doc;
}

// Teilnehmer der Session anmelden (leerer Stimmzettel) und Session als aktiv setzen
export async function joinSession(sessionId, participant) {
    const session = sessions.value.find(s => s._id === sessionId);
    if (!session) return null;
    if (!session.votes[participant]) {
        session.votes[participant] = { hasVoted: false, votes: {} };
        await persist(session);
    }
    currentSession.value = session;
    return session;
}

export async function submitVotes(session, participant, votes) {
    const next = { ...session.votes, [participant]: { hasVoted: true, votes: { ...votes } } };
    session.votes = next;
    await persist(session);
    return session;
}

export async function persist(session) {
    const base = {
        type: consensusStructure.value.type,
        subType: consensusStructure.value.subType,
        title: session.title || `${DEFAULT_TITLE} — ${session.question}`,
        shareWithGroup: false,
        shareWithDepartment: false,
        public: false,
        content: serializeSession(session),
    };
    const canUpdate = !session.owner
        || (currentUserId.value && session.owner === currentUserId.value);
    if (session._id && canUpdate) {
        await dpClient.updateDocument(session._id, base);
    } else {
        const created = await dpClient.createDocument(base);
        session._id = created._id;
        session.owner = currentUserId.value || '';
        // Liste aktualisieren, falls der Session-Datensatz noch nicht enthalten ist
        if (!sessions.value.some(s => s._id === session._id)) {
            sessions.value.unshift(deserializeSession(created));
        }
    }
    return session;
}

export { sessions, currentSession, sessionsLoading, loadError, TOOL_NAME };
