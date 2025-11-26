import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { GoogleGenAI } from '@google/genai';
import { useAppData } from '../../hooks/useAppData';
import { useLocalization } from '../../i18n/LanguageProvider';
import { SparklesIcon, SendIcon, TractorIcon } from '../../components/icons';
import { BookingListItem } from './BookingListItem';
import { CommodityPrices } from './CommodityPrices';
import { BookingModal } from '../provider/BookingModal';
import { BookingDetailsModal } from './BookingDetailsModal';
import { LiveTrackingMap } from './LiveTrackingMap';
import { ProfilePictureModal } from './ProfilePictureModal';

const ActionChip: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
    <button
        onClick={onClick}
        className="px-3 py-1.5 bg-surface hover:bg-slate-700 border border-slate-600 rounded-full text-sm text-textSecondary hover:text-textPrimary transition-colors"
    >
        {label}
    </button>
);

const DailyBriefing: React.FC<{ onAction: (intent: string, payload?: any) => void }> = ({ onAction }) => {
    const { t } = useLocalization();
    const [briefing, setBriefing] = useState<string | null>(null);
    const { farmer, bookings, providerAvailability } = useAppData();

    useEffect(() => {
        const generateBriefing = async () => {
            if (!process.env.API_KEY || !farmer) return;
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `You are an agricultural co-pilot AI. Generate a short, 2-3 sentence daily briefing for a farmer named ${farmer.name}.
            Current context:
            - Recent bookings: ${JSON.stringify(bookings.slice(0, 2).map(b => ({ status: b.status, acres: b.acres })))}
            - Provider availability: ${providerAvailability.available ? 'Available' : `Unavailable because: ${providerAvailability.reason}`}
            - Today's date: ${new Date().toDateString()}
            
            Synthesize this into a helpful, concise summary. Mention the most important booking status update. Give one proactive suggestion. For example: "Good morning! Your last spray was completed. With the provider available, now might be a good time to plan your next spray for the upcoming week."
            Respond in plain text.`;

            try {
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: prompt,
                });
                setBriefing(response.text);
            } catch (error) {
                console.error("Failed to generate briefing:", error);
                setBriefing("Could not load AI briefing. Please check your connection or API key.");
            }
        };
        generateBriefing();
    }, [farmer, bookings, providerAvailability]);

    return (
        <div className="space-y-4">
            <div>
                <h3 className="font-semibold text-secondary mb-2">{t('dailyBriefing')}</h3>
                <p className="text-sm text-textSecondary">
                    {briefing === null ? "Generating your briefing..." : briefing}
                </p>
            </div>
            <div>
                <h3 className="font-semibold text-secondary mb-3">{t('actionChips')}</h3>
                <div className="flex flex-wrap gap-2">
                    <ActionChip label={t('bookNewSpray')} onClick={() => onAction('book_service')} />
                    <ActionChip label={t('viewAllBookings')} onClick={() => onAction('view_bookings', { status: 'all' })} />
                    <ActionChip label={t('checkCommodityPrices')} onClick={() => onAction('check_prices')} />
                </div>
            </div>
        </div>
    );
};

const Canvas: React.FC<{ content: React.ReactNode }> = ({ content }) => {
    const { t } = useLocalization();
    return (
        <div className="bg-slate-900/50 rounded-2xl h-full flex flex-col p-4">
            {content || (
                <div className="m-auto text-center text-slate-500">
                    <SparklesIcon className="w-16 h-16 mx-auto mb-4 animate-pulse-strong" />
                    <h2 className="text-2xl font-bold text-textPrimary">{t('aiDefaultCanvas')}</h2>
                    <p>{t('aiCanvasWelcome')}</p>
                </div>
            )}
        </div>
    );
};

export const AIWorkspace: React.FC = () => {
    const { t } = useLocalization();
    const {
        farmer, bookings, addToConversation, conversation, currentCanvas, setCurrentCanvas,
        openBookingModal, closeBookingModal, isBookingModalOpen, setActiveDetailBooking,
        activeDetailBooking
    } = useAppData();
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const conversationEndRef = useRef<HTMLDivElement>(null);
    const hasSentGreetingRef = useRef(false);

    const handleIntent = useCallback((intent: string, payload: any = {}) => {
        switch (intent) {
            case 'book_service':
                openBookingModal({ acres: payload.acres });
                break;
            case 'view_bookings':
                const filteredBookings = payload.status === 'all'
                    ? bookings.filter(b => b.farmerId === farmer?.id)
                    : bookings.filter(b => b.farmerId === farmer?.id && b.status.toLowerCase() === payload.status);

                setCurrentCanvas(
                    <div className="overflow-y-auto h-full pr-2 space-y-4">
                        <h2 className="text-xl font-bold p-2 sticky top-0 bg-slate-900/80 backdrop-blur-sm z-10">
                            {payload.status === 'all' ? 'All Bookings' : `${payload.status.charAt(0).toUpperCase() + payload.status.slice(1)} Bookings`}
                        </h2>
                        {filteredBookings.length > 0
                            ? filteredBookings.map(b => <BookingListItem key={b.id} booking={b} onClick={() => setActiveDetailBooking(b)} />)
                            : <p className="p-4 text-center text-textSecondary">No bookings found with that status.</p>
                        }
                    </div>
                );
                break;
            case 'check_prices':
                setCurrentCanvas(<CommodityPrices />);
                break;
            case 'track_drone':
                const activeBooking = bookings.find(b => b.farmerId === farmer?.id && ['En-route', 'In Progress'].includes(b.status));
                if (activeBooking) {
                    setActiveDetailBooking(activeBooking);
                } else {
                     addToConversation({ sender: 'ai', content: "You don't have any active bookings to track right now." });
                }
                break;
            default:
                 addToConversation({ sender: 'ai', content: "Sorry, I'm not sure how to handle that yet." });
        }
    }, [bookings, farmer, openBookingModal, setCurrentCanvas, addToConversation, setActiveDetailBooking]);
    
     const parseCommand = useCallback(async (command: string) => {
        if (!process.env.API_KEY) {
            addToConversation({ sender: 'ai', content: "AI processing is disabled. Please configure your API key." });
            return;
        }
        setIsThinking(true);
        addToConversation({ sender: 'user', content: command });

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const model = 'gemini-2.5-flash';
        const systemInstruction = `You are an agricultural assistant AI. Your task is to parse the user's command into a JSON object.
        Valid intents are: 'book_service', 'view_bookings', 'check_prices', 'track_drone', 'chat'.
        For 'view_bookings', the status entity can be 'pending', 'accepted', 'en-route', 'in progress', 'completed', 'cancelled', or 'all'.
        For 'book_service', extract the number of acres if mentioned.
        If the user is making small talk, use the 'chat' intent.
        Respond ONLY with a valid JSON object. Example: {"intent": "book_service", "payload": {"acres": 15}}`;
        
        try {
            const response = await ai.models.generateContent({
                model,
                contents: command,
                config: { systemInstruction, responseMimeType: 'application/json' }
            });
            const resultText = response.text.trim();
            const result = JSON.parse(resultText);
            
            if (result.intent === 'chat') {
                addToConversation({ sender: 'ai', content: result.response || "How can I help you with your farm?" });
            } else {
                handleIntent(result.intent, result.payload);
            }

        } catch (error) {
            console.error("Gemini parsing error:", error);
            addToConversation({ sender: 'ai', content: "I had trouble understanding that. Could you try rephrasing?" });
        } finally {
            setIsThinking(false);
        }
    }, [addToConversation, handleIntent]);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !isThinking) {
            parseCommand(input.trim());
            setInput('');
        }
    };

    useEffect(() => {
        if (farmer && !hasSentGreetingRef.current) {
            addToConversation({
                sender: 'ai',
                content: <h2 className="text-2xl font-bold">{t('aiGreeting', { name: farmer.name.split(' ')[0] })}</h2>
            });
            addToConversation({
                sender: 'ai',
                content: <DailyBriefing onAction={(intent, payload) => handleIntent(intent, payload)} />
            });
            hasSentGreetingRef.current = true;
        }
    }, [farmer, addToConversation, t, handleIntent]);

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation]);
    
    const memoizedCanvas = useMemo(() => <Canvas content={currentCanvas} />, [currentCanvas]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-10rem)]">
            {/* Left Panel: Co-pilot */}
            <div className="bg-surface rounded-2xl flex flex-col p-4 h-full">
                <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                    {conversation.map(turn => (
                        <div key={turn.id} className={`flex items-start gap-3 animate-fade-in ${turn.sender === 'user' ? 'justify-end' : ''}`}>
                            {turn.sender === 'ai' && <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center flex-shrink-0 mt-1"><SparklesIcon className="w-5 h-5 text-white"/></div>}
                            <div className={`p-3 rounded-2xl max-w-md ${turn.sender === 'ai' ? 'bg-slate-700/50' : 'bg-primary'}`}>
                                <div className="text-sm text-textPrimary whitespace-pre-wrap">{turn.content}</div>
                            </div>
                            {turn.sender === 'user' && (
                                <button onClick={() => setIsProfileModalOpen(true)} className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1 focus:outline-none focus:ring-2 focus:ring-accent">
                                    {farmer?.profilePicture ? (
                                        <img src={farmer.profilePicture} alt="Your profile picture" className="w-full h-full object-cover rounded-full" />
                                    ) : (
                                        <TractorIcon className="w-5 h-5 text-accent"/>
                                    )}
                                </button>
                            )}
                        </div>
                    ))}
                    <div ref={conversationEndRef} />
                </div>
                <form onSubmit={handleSubmit} className="mt-4 relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={isThinking}
                        placeholder={isThinking ? t('aiCommandPlaceholderLoading') : t('aiCommandPlaceholder')}
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-full py-3 pl-4 pr-12 text-textPrimary placeholder:text-textSecondary focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button type="submit" disabled={isThinking || !input.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary rounded-full text-white hover:bg-primary-dark disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors">
                        <SendIcon className="w-5 h-5"/>
                    </button>
                </form>
            </div>

            {/* Right Panel: Canvas */}
            {memoizedCanvas}

            {/* Modals are rendered outside the main layout */}
            <BookingModal isOpen={isBookingModalOpen} onClose={closeBookingModal} />
            <BookingDetailsModal
                booking={activeDetailBooking}
                isOpen={!!activeDetailBooking}
                onClose={() => setActiveDetailBooking(null)}
                role="farmer"
            />
            <ProfilePictureModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
        </div>
    );
};