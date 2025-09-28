import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageCircle, Send, Bot, User, Sparkles, Brain,
  Heart, Target, Clock, Star, Plus, X, ArrowRight,
  CheckCircle, AlertTriangle, Lightbulb, Zap
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  type?: 'text' | 'assessment' | 'plan';
}

interface AssessmentQuestion {
  id: string;
  question: string;
  type: 'open' | 'scale' | 'multiple';
  options?: string[];
  category: string;
}

interface TherapyPlan {
  issue: string;
  severity: string;
  planDuration: string;
  recommendations: Array<{
    moduleId: string;
    title: string;
    description: string;
    priority: number;
    color: string;
  }>;
}

function ChatbotPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showAssessment, setShowAssessment] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [selectedIssue, setSelectedIssue] = useState<string>('');
  const [isWaitingForAnswer, setIsWaitingForAnswer] = useState(false);
  const [currentAssessmentQuestions, setCurrentAssessmentQuestions] = useState<AssessmentQuestion[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const mentalHealthIssues = [
    { id: 'anxiety', name: 'Anxiety Disorders', description: 'Excessive worry, panic attacks, social anxiety' },
    { id: 'depression', name: 'Depression', description: 'Persistent sadness, loss of interest, low energy' },
    { id: 'stress', name: 'Stress Management', description: 'Work stress, life transitions, overwhelm' },
    { id: 'trauma', name: 'Trauma & PTSD', description: 'Past traumatic experiences, flashbacks, nightmares' },
    { id: 'relationships', name: 'Relationship Issues', description: 'Communication problems, conflicts, boundaries' },
    { id: 'self-esteem', name: 'Self-Esteem', description: 'Low confidence, negative self-talk, self-worth' },
    { id: 'sleep', name: 'Sleep Disorders', description: 'Insomnia, sleep anxiety, irregular sleep patterns' },
    { id: 'addiction', name: 'Addiction Recovery', description: 'Substance abuse, behavioral addictions' }
  ];

  const assessmentQuestions = {
    anxiety: [
      {
        id: 'anxiety_1',
        question: 'Can you describe a recent situation where you felt anxious? What was happening around you and what thoughts went through your mind?',
        type: 'open' as const,
        category: 'anxiety'
      },
      {
        id: 'anxiety_2',
        question: 'On a scale of 1-10, how would you rate your average anxiety level over the past week?',
        type: 'scale' as const,
        category: 'anxiety'
      },
      {
        id: 'anxiety_3',
        question: 'Which physical symptoms do you experience when anxious?',
        type: 'multiple' as const,
        options: ['Racing heart', 'Sweating', 'Trembling', 'Shortness of breath', 'Nausea', 'Dizziness'],
        category: 'anxiety'
      },
      {
        id: 'anxiety_4',
        question: 'How often do you avoid situations because of anxiety?',
        type: 'multiple' as const,
        options: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'],
        category: 'anxiety'
      },
      {
        id: 'anxiety_5',
        question: 'What coping strategies have you tried before, and how effective were they?',
        type: 'open' as const,
        category: 'anxiety'
      }
    ],
    depression: [
      {
        id: 'depression_1',
        question: 'How would you describe your mood over the past two weeks?',
        type: 'open' as const,
        category: 'depression'
      },
      {
        id: 'depression_2',
        question: 'On a scale of 1-10, how would you rate your energy levels recently?',
        type: 'scale' as const,
        category: 'depression'
      },
      {
        id: 'depression_3',
        question: 'Which activities did you used to enjoy that you find difficult now?',
        type: 'open' as const,
        category: 'depression'
      },
      {
        id: 'depression_4',
        question: 'How has your sleep been affected?',
        type: 'multiple' as const,
        options: ['Trouble falling asleep', 'Waking up early', 'Sleeping too much', 'Restless sleep', 'No sleep issues'],
        category: 'depression'
      },
      {
        id: 'depression_5',
        question: 'What thoughts go through your mind when you feel down?',
        type: 'open' as const,
        category: 'depression'
      }
    ],
    stress: [
      {
        id: 'stress_1',
        question: 'What are the main sources of stress in your life right now?',
        type: 'open' as const,
        category: 'stress'
      },
      {
        id: 'stress_2',
        question: 'On a scale of 1-10, how overwhelmed do you feel on a typical day?',
        type: 'scale' as const,
        category: 'stress'
      },
      {
        id: 'stress_3',
        question: 'How does stress typically show up in your body?',
        type: 'multiple' as const,
        options: ['Headaches', 'Muscle tension', 'Fatigue', 'Stomach issues', 'Sleep problems', 'Irritability'],
        category: 'stress'
      },
      {
        id: 'stress_4',
        question: 'What time management or organizational challenges do you face?',
        type: 'open' as const,
        category: 'stress'
      },
      {
        id: 'stress_5',
        question: 'How do you currently try to manage stress?',
        type: 'open' as const,
        category: 'stress'
      }
    ]
  };

  useEffect(() => {
    // Initialize with welcome message
    const welcomeMessage: Message = {
      id: '1',
      text: `Hello ${user?.name}! I'm your AI mental health assistant. I'm here to provide support, guidance, and help you create a personalized therapy plan. How are you feeling today?`,
      sender: 'bot',
      timestamp: new Date(),
      type: 'text'
    };
    setMessages([welcomeMessage]);
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const addMessage = (text: string, sender: 'user' | 'bot', type: 'text' | 'assessment' | 'plan' = 'text') => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender,
      timestamp: new Date(),
      type
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const simulateTyping = (callback: () => void, delay: number = 1500) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      callback();
    }, delay);
  };

  const startAssessment = (issue: string) => {
    setSelectedIssue(issue);
    const questions = assessmentQuestions[issue as keyof typeof assessmentQuestions] || [];
    setCurrentAssessmentQuestions(questions);
    setCurrentQuestion(0);
    setAssessmentAnswers({});
    setShowAssessment(true);
    setIsWaitingForAnswer(true);

    const issueData = mentalHealthIssues.find(i => i.id === issue);
    addMessage(`Great! I'll ask you some questions about ${issueData?.name.toLowerCase()} to create the best therapy plan for you. Let's begin:`, 'bot');
  };

  const handleAssessmentAnswer = (answer: string) => {
    if (!isWaitingForAnswer || currentAssessmentQuestions.length === 0) return;

    const currentQ = currentAssessmentQuestions[currentQuestion];
    
    // Save the answer
    setAssessmentAnswers(prev => ({
      ...prev,
      [currentQ.id]: answer
    }));

    // Add user's answer to chat
    addMessage(answer, 'user');

    // Move to next question or complete assessment
    if (currentQuestion < currentAssessmentQuestions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      simulateTyping(() => {
        addMessage("Thank you for your response. Let's continue with the next question:", 'bot');
      }, 1000);
    } else {
      // Assessment complete
      setShowAssessment(false);
      setIsWaitingForAnswer(false);
      simulateTyping(() => {
        addMessage("Thank you for completing the assessment! I'm analyzing your responses to create a personalized therapy plan...", 'bot');
        setTimeout(() => {
          generateTherapyPlan();
        }, 2000);
      }, 1000);
    }
  };

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    // If waiting for assessment answer, handle it specially
    if (isWaitingForAnswer && showAssessment) {
      handleAssessmentAnswer(inputMessage.trim());
      setInputMessage('');
      return;
    }

    addMessage(inputMessage, 'user');
    const userMessage = inputMessage.toLowerCase();
    setInputMessage('');

    // Check for assessment trigger
    if (userMessage.includes('assessment') || userMessage.includes('therapy plan') || userMessage.includes('help me')) {
      simulateTyping(() => {
        addMessage("I'd be happy to help you create a personalized therapy plan! First, let me understand what you're dealing with. Which of these areas would you like to focus on?", 'bot');
        setTimeout(() => {
          showIssueSelection();
        }, 500);
      });
      return;
    }

    // Generate contextual response
    simulateTyping(() => {
      generateBotResponse(userMessage);
    });
  };

  const showIssueSelection = () => {
    const issueButtons = mentalHealthIssues.map(issue => 
      `• ${issue.name}: ${issue.description}`
    ).join('\n');
    
    addMessage(`Here are the main areas I can help you with:\n\n${issueButtons}\n\nPlease type the name of the area you'd like to focus on, or say "anxiety", "depression", "stress", etc.`, 'bot');
  };

  const generateBotResponse = (userMessage: string) => {
    // Check if user is selecting an issue
    const selectedIssueMatch = mentalHealthIssues.find(issue => 
      userMessage.includes(issue.id) || 
      userMessage.toLowerCase().includes(issue.name.toLowerCase()) ||
      (issue.name.includes('Anxiety') && userMessage.includes('anxiety')) ||
      (issue.name.includes('Depression') && userMessage.includes('depression'))
    );

    if (selectedIssueMatch) {
      addMessage(`I'd like to start an assessment for ${selectedIssueMatch.name}. This will help me understand your specific situation better.`, 'bot');
      setTimeout(() => {
        startAssessment(selectedIssueMatch.id);
      }, 1000);
      return;
    }

    // Generate contextual responses
    const responses = [
      "I understand. Can you tell me more about what you're experiencing?",
      "That sounds challenging. How long have you been feeling this way?",
      "Thank you for sharing that with me. What would you like to work on first?",
      "I hear you. What kind of support are you looking for today?",
      "It's brave of you to reach out. How can I best help you right now?",
      "I'm here to listen and support you. What's been on your mind lately?"
    ];

    // Provide specific responses based on keywords
    if (userMessage.includes('anxious') || userMessage.includes('worried')) {
      addMessage("I understand you're feeling anxious. Anxiety is very common and treatable. Would you like me to start an assessment to create a personalized anxiety management plan?", 'bot');
    } else if (userMessage.includes('sad') || userMessage.includes('depressed')) {
      addMessage("I'm sorry you're feeling this way. Depression can be very difficult, but there are effective treatments available. Would you like to start an assessment for depression?", 'bot');
    } else if (userMessage.includes('stressed') || userMessage.includes('overwhelmed')) {
      addMessage("Stress can really impact our daily lives. I can help you develop better stress management strategies. Would you like to start a stress assessment?", 'bot');
    } else {
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      addMessage(randomResponse, 'bot');
    }
  };

  const generateTherapyPlan = () => {
    const issueData = mentalHealthIssues.find(i => i.id === selectedIssue);
    if (!issueData) return;

    // Analyze answers to determine severity and create plan
    const severity = determineSeverity();
    const plan = createTherapyPlan(selectedIssue, severity);

    // Save the plan
    const userProgress = {
      userId: user?.id,
      currentPlan: plan,
      startDate: new Date().toISOString(),
      completedTherapies: [],
      assessmentAnswers
    };
    localStorage.setItem('mindcare_user_progress', JSON.stringify(userProgress));

    // Present the plan
    addMessage(`Based on your responses, I've created a personalized ${plan.planDuration} therapy plan for ${plan.issue}. Here's what I recommend:`, 'bot', 'plan');
    
    setTimeout(() => {
      const planDetails = plan.recommendations.map((rec, index) => 
        `${index + 1}. ${rec.title}: ${rec.description}`
      ).join('\n');
      
      addMessage(`Your Therapy Plan:\n\n${planDetails}\n\nYou can start with any of these therapies from the Therapies section. I recommend beginning with the highest priority items. How does this plan sound to you?`, 'bot');
    }, 2000);
  };

  const determineSeverity = (): string => {
    // Simple severity assessment based on scale questions
    const scaleAnswers = Object.values(assessmentAnswers)
      .filter(answer => !isNaN(parseInt(answer)))
      .map(answer => parseInt(answer));
    
    if (scaleAnswers.length === 0) return 'moderate';
    
    const average = scaleAnswers.reduce((sum, val) => sum + val, 0) / scaleAnswers.length;
    
    if (average <= 3) return 'mild';
    if (average <= 6) return 'moderate';
    return 'severe';
  };

  const createTherapyPlan = (issue: string, severity: string): TherapyPlan => {
    const basePlans = {
      anxiety: {
        issue: 'Anxiety Disorders',
        severity,
        planDuration: severity === 'mild' ? '4-6 weeks' : severity === 'moderate' ? '8-12 weeks' : '12-16 weeks',
        recommendations: [
          { moduleId: 'mindfulness', title: 'Mindfulness & Breathing', description: 'Learn breathing techniques to manage anxiety', priority: 1, color: 'from-blue-500 to-cyan-500' },
          { moduleId: 'cbt', title: 'CBT Thought Records', description: 'Challenge anxious thoughts with evidence', priority: 2, color: 'from-purple-500 to-pink-500' },
          { moduleId: 'exposure', title: 'Exposure Therapy', description: 'Gradually face feared situations', priority: 3, color: 'from-orange-500 to-red-500' },
          { moduleId: 'stress', title: 'Stress Management', description: 'Develop healthy coping strategies', priority: 4, color: 'from-teal-500 to-green-500' }
        ]
      },
      depression: {
        issue: 'Depression',
        severity,
        planDuration: severity === 'mild' ? '6-8 weeks' : severity === 'moderate' ? '10-14 weeks' : '16-20 weeks',
        recommendations: [
          { moduleId: 'cbt', title: 'CBT Thought Records', description: 'Address negative thought patterns', priority: 1, color: 'from-purple-500 to-pink-500' },
          { moduleId: 'gratitude', title: 'Gratitude Journal', description: 'Build positive thinking habits', priority: 2, color: 'from-green-500 to-teal-500' },
          { moduleId: 'mindfulness', title: 'Mindfulness Practice', description: 'Increase present-moment awareness', priority: 3, color: 'from-blue-500 to-cyan-500' },
          { moduleId: 'music', title: 'Relaxation Music', description: 'Use music therapy for mood regulation', priority: 4, color: 'from-purple-500 to-blue-500' }
        ]
      },
      stress: {
        issue: 'Stress Management',
        severity,
        planDuration: severity === 'mild' ? '3-4 weeks' : severity === 'moderate' ? '6-8 weeks' : '10-12 weeks',
        recommendations: [
          { moduleId: 'stress', title: 'Stress Management', description: 'Learn effective stress reduction techniques', priority: 1, color: 'from-teal-500 to-green-500' },
          { moduleId: 'mindfulness', title: 'Mindfulness & Breathing', description: 'Practice mindful stress relief', priority: 2, color: 'from-blue-500 to-cyan-500' },
          { moduleId: 'music', title: 'Relaxation Music', description: 'Use calming music for stress relief', priority: 3, color: 'from-purple-500 to-blue-500' },
          { moduleId: 'tetris', title: 'Tetris Therapy', description: 'Gamified stress relief and focus', priority: 4, color: 'from-cyan-500 to-blue-500' }
        ]
      }
    };

    return basePlans[issue as keyof typeof basePlans] || basePlans.anxiety;
  };

  const getCurrentQuestion = () => {
    if (currentAssessmentQuestions.length === 0) return null;
    return currentAssessmentQuestions[currentQuestion];
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={`h-screen flex flex-col ${
      theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-blue-50 to-teal-50'
    }`}>
      <div className="flex-1 overflow-y-auto p-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-4"
        >
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            AI Mental Health Assistant
          </h1>
          <p className={`text-sm ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Your personal AI companion for mental wellness support and guidance
          </p>
        </motion.div>

        {/* Chat Messages */}
        <div className={`flex-1 p-4 rounded-xl shadow-lg mb-4 ${
          theme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                    message.sender === 'user'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                      : theme === 'dark'
                      ? 'bg-gray-700 text-gray-200'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    <div className="flex items-start space-x-2">
                      {message.sender === 'bot' && (
                        <Bot className="w-5 h-5 mt-0.5 text-purple-500" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm whitespace-pre-line">{message.text}</p>
                        <p className={`text-xs mt-1 opacity-70`}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing Indicator */}
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className={`px-4 py-3 rounded-2xl ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                }`}>
                  <div className="flex items-center space-x-2">
                    <Bot className="w-5 h-5 text-purple-500" />
                    <div className="flex space-x-1">
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                        className="w-2 h-2 bg-purple-500 rounded-full"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                        className="w-2 h-2 bg-purple-500 rounded-full"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                        className="w-2 h-2 bg-purple-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Message Input */}
        <div className={`p-4 rounded-xl shadow-lg ${
          theme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={isWaitingForAnswer ? "Type your answer here..." : "Type your message here..."}
                className={`w-full px-4 py-3 rounded-xl border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:outline-none focus:ring-2 focus:ring-purple-500`}
              />
              {isWaitingForAnswer && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="w-2 h-2 bg-purple-500 rounded-full"
                  />
                </div>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSendMessage}
              disabled={!inputMessage.trim()}
              className="p-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl hover:from-purple-600 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              <Send className="w-5 h-5" />
            </motion.button>
          </div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 flex flex-wrap gap-2 justify-center"
        >
          {[
            'I need help with anxiety',
            'I feel depressed',
            'I\'m stressed',
            'Start assessment',
            'Create therapy plan'
          ].map((suggestion, index) => (
            <motion.button
              key={index}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setInputMessage(suggestion);
                setTimeout(() => handleSendMessage(), 100);
              }}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              } shadow-lg`}
            >
              {suggestion}
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Assessment Question Modal */}
      <AnimatePresence>
        {showAssessment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={`max-w-lg w-full rounded-2xl shadow-2xl ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                      <Brain className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className={`text-lg font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-800'
                      }`}>
                        Assessment Question
                      </h3>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        Question {currentQuestion + 1} of {currentAssessmentQuestions.length}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowAssessment(false);
                      setIsWaitingForAnswer(false);
                      addMessage("Assessment cancelled. Feel free to start again anytime!", 'bot');
                    }}
                    className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className={`w-full h-2 rounded-full mb-6 ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                }`}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300"
                    style={{ width: `${((currentQuestion + 1) / currentAssessmentQuestions.length) * 100}%` }}
                  />
                </div>

                {/* Question */}
                {getCurrentQuestion() && (
                  <div className="mb-6">
                    <div className={`p-4 rounded-lg mb-4 ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <p className={`text-lg ${
                        theme === 'dark' ? 'text-white' : 'text-gray-800'
                      }`}>
                        {getCurrentQuestion()?.question}
                      </p>
                    </div>

                    {/* Question Type Specific UI */}
                    {getCurrentQuestion()?.type === 'scale' && (
                      <div className="text-center">
                        <p className={`text-sm mb-4 ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          Please rate from 1 (lowest) to 10 (highest)
                        </p>
                        <div className="flex justify-center space-x-2">
                          {[...Array(10)].map((_, i) => (
                            <motion.button
                              key={i + 1}
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => {
                                setInputMessage((i + 1).toString());
                              }}
                              className={`w-10 h-10 rounded-lg font-bold transition-all duration-200 ${
                                inputMessage === (i + 1).toString()
                                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                                  : theme === 'dark'
                                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {i + 1}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}

                    {getCurrentQuestion()?.type === 'multiple' && getCurrentQuestion()?.options && (
                      <div className="space-y-2">
                        <p className={`text-sm mb-3 ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          Select all that apply:
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {getCurrentQuestion()?.options?.map((option) => (
                            <motion.button
                              key={option}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => {
                                const currentAnswers = inputMessage.split(', ').filter(a => a.trim());
                                if (currentAnswers.includes(option)) {
                                  const newAnswers = currentAnswers.filter(a => a !== option);
                                  setInputMessage(newAnswers.join(', '));
                                } else {
                                  setInputMessage([...currentAnswers, option].join(', '));
                                }
                              }}
                              className={`p-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                inputMessage.includes(option)
                                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                                  : theme === 'dark'
                                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {option}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Instructions */}
                <div className={`p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-blue-900/20 border border-blue-800' : 'bg-blue-50 border border-blue-200'
                }`}>
                  <div className="flex items-center space-x-2">
                    <Lightbulb className="w-4 h-4 text-blue-500" />
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-blue-300' : 'text-blue-700'
                    }`}>
                      {getCurrentQuestion()?.type === 'open' 
                        ? 'Please type your answer in the chat box below and press send.'
                        : getCurrentQuestion()?.type === 'scale'
                        ? 'Click a number above or type it in the chat box below.'
                        : 'Select your answers above or type them in the chat box below.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ChatbotPage;