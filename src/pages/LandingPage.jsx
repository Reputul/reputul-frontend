import React, { useState } from "react";
import { Link } from "react-router-dom"; // Added Link import
import waitlistService from "../api/WaitlistService";
import { 
  Star, 
  CheckCircle, 
  TrendingUp, 
  ShieldAlert, 
  MessageSquare, 
  Clock,
  Layers,
  Reply,
  ArrowRight,
  Menu,
  X,
  Smartphone,
  Mail
} from "lucide-react";

// CHANGED (truthful marketing): this page only says what the app does today. No invented ratings, customer
// counts, spots counters, company names or statistics. If a number goes here, link its source.

const PROBLEMS = [
  {
    icon: Clock,
    title: "It's easy to forget to ask",
    text: "The job's done, the next one is waiting, and the review request never goes out.",
  },
  {
    icon: MessageSquare,
    title: "Asking can feel awkward",
    text: "A short, friendly message does it for you.",
  },
  {
    icon: Layers,
    title: "Reviews are spread out",
    text: "Checking Google and Facebook separately makes it easy to miss one that needs a reply.",
  },
];

const FEATURES = [
  {
    icon: Smartphone,
    title: "Ask by text or email",
    text: "When you finish a job or appointment, open \"Ask for a review\", add your customer, and send it now or schedule it for later.",
  },
  {
    icon: CheckCircle,
    title: "Every customer gets the same choices",
    text: "Anyone you ask can leave a public review or message you privately. They see every review option, whatever their rating.",
  },
  {
    icon: Star,
    title: "Google and Facebook together",
    text: "Connect your Google Business Profile and Facebook Page to see your reviews in one dashboard.",
  },
  {
    icon: Reply,
    title: "Reply from Reputul",
    text: "Write your own reply or start from an AI suggestion. Nothing is posted until you approve it.",
  },
];

const LandingPage = () => {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !email.includes('@')) {
      setError("Please enter a valid email address");
      return;
    }
    setIsLoading(true);

    try {
      const result = await waitlistService.addToWaitlist(email);
      if (result.success) {
        setIsSubmitted(true);
        setEmail("");
      } else {
        setError(result.message || "Something went wrong.");
      }
    } catch (error) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToWaitlist = () => {
    document.getElementById("waitlist")?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-[#7d2ae8] selection:text-white">
      
      {/* --- NAV --- */}
      <nav className="fixed w-full z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#7d2ae8] rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-purple-200">
                R
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">Reputul</span>
              <span className="hidden sm:inline-block bg-purple-100 text-[#7d2ae8] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Private Beta
              </span>
            </div>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-6">
              <button onClick={scrollToWaitlist} className="text-sm font-medium text-slate-600 hover:text-[#7d2ae8] transition-colors">
                How it Works
              </button>
              <button onClick={scrollToWaitlist} className="text-sm font-medium text-slate-600 hover:text-[#7d2ae8] transition-colors">
                Founder's Offer
              </button>
              <button 
                onClick={scrollToWaitlist}
                className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-lg shadow-slate-900/20 hover:shadow-slate-900/30 hover:-translate-y-0.5"
              >
                Get Early Access
              </button>
            </div>

            {/* Mobile Toggle */}
            <div className="md:hidden">
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-slate-600">
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 p-4 space-y-4 shadow-xl">
            <button onClick={scrollToWaitlist} className="block w-full text-left py-2 font-medium text-slate-600">How it Works</button>
            <button onClick={scrollToWaitlist} className="block w-full text-left py-2 font-medium text-slate-600">Features</button>
            <button onClick={scrollToWaitlist} className="block w-full bg-[#7d2ae8] text-white py-3 rounded-lg font-bold">Join Waitlist</button>
          </div>
        )}
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            
            {/* Copy */}
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 border border-purple-100 text-[#7d2ae8] text-sm font-medium mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7d2ae8] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#7d2ae8]"></span>
                </span>
                Private beta
              </div>
              
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 mb-6 leading-[1.1]">
                Ask every customer for a review. <span className="text-[#7d2ae8]">Reply in one place.</span>
              </h1>
              
              {/* CHANGED (truthful marketing): describes what the app does, for any local service business */}
              <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                Reputul helps local service businesses ask for a review when a job or appointment is done, then read and reply to Google and Facebook reviews from one dashboard.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <button 
                  onClick={scrollToWaitlist}
                  className="bg-[#7d2ae8] hover:bg-[#6020b0] text-white px-8 py-4 rounded-xl text-lg font-bold transition-all shadow-xl shadow-purple-500/20 hover:shadow-purple-500/40 hover:-translate-y-1 flex items-center justify-center gap-2"
                >
                  Join the waitlist
                  <ArrowRight size={20} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-[#7d2ae8]" />
                  No credit card to join
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-[#7d2ae8]" />
                  Text or email
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-[#7d2ae8]" />
                  Google and Facebook
                </div>
              </div>
            </div>

            {/* Visual: The Phone Mockup */}
            <div className="relative mx-auto lg:ml-auto w-full max-w-[400px]">
              <div className="absolute top-0 -right-20 w-72 h-72 bg-[#7d2ae8] rounded-full mix-blend-multiply filter blur-[64px] opacity-20 animate-pulse"></div>
              <div className="absolute bottom-0 -left-20 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-[64px] opacity-30 animate-pulse delay-1000"></div>

              {/* CHANGED (truthful marketing): labeled as an example, no made-up company name */}
              <p className="relative text-center text-sm font-medium text-slate-500 mb-4">Example</p>
              <div className="relative bg-slate-900 rounded-[2.5rem] p-4 shadow-2xl border-4 border-slate-800 rotate-[-3deg] hover:rotate-0 transition-transform duration-500">
                <div className="bg-white rounded-[2rem] overflow-hidden h-[500px] relative">
                  <div className="bg-slate-100 px-6 py-3 flex justify-between items-center text-xs font-medium text-slate-500">
                    <span>9:41</span>
                    <div className="flex gap-1">
                      <div className="w-4 h-4 bg-slate-300 rounded-sm"></div>
                      <div className="w-4 h-4 bg-slate-300 rounded-full"></div>
                    </div>
                  </div>
                  
                  <div className="p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold">YB</div>
                      <div className="text-sm font-semibold text-slate-900">Your Business</div>
                    </div>

                    <div className="bg-gray-100 rounded-2xl rounded-tl-none p-4 max-w-[85%]">
                      <p className="text-sm text-slate-700 leading-relaxed">
                        Hi Sarah! Thanks for choosing Your Business. Would you mind taking 30 seconds to share your experience?
                      </p>
                      <div className="mt-3 bg-white rounded-xl p-3 border border-gray-200 shadow-sm cursor-pointer hover:border-[#7d2ae8]/50 transition-colors">
                        <div className="flex gap-1 justify-center mb-2">
                          {[1,2,3,4,5].map(s => <Star key={s} size={16} className="text-yellow-400 fill-yellow-400" />)}
                        </div>
                        <div className="text-center text-xs font-bold text-[#7d2ae8]">Tap to Review</div>
                      </div>
                    </div>

                    <div className="bg-[#7d2ae8] text-white rounded-2xl rounded-tr-none p-4 max-w-[85%] ml-auto">
                      <p className="text-sm leading-relaxed">
                        Just did! You guys were great. Thanks for the quick fix! 👍
                      </p>
                    </div>
                    
                    <div className="absolute bottom-8 left-4 right-4 bg-slate-800/90 backdrop-blur text-white p-4 rounded-xl shadow-xl flex items-center gap-3 animate-bounce">
                      <div className="p-2 bg-green-500 rounded-full">
                        <TrendingUp size={16} className="text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-medium text-slate-300">Reputul Alert</div>
                        <div className="text-sm font-bold">+1 New Google Review!</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHANGED (truthful marketing): removed the company-name strip; there are no customers to name yet */}

      {/* --- PROBLEM --- */}
      {/* CHANGED (truthful marketing): removed the unsourced statistic and the "buffer system" card */}
      <section className="py-24 bg-slate-50 border-t border-slate-200" aria-labelledby="problem-heading">
        <div className="max-w-3xl mx-auto px-4 text-center mb-12">
          <h2 id="problem-heading" className="text-3xl md:text-5xl font-bold text-slate-900">
            Why reviews slip through the cracks
          </h2>
        </div>

        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-6">
          {PROBLEMS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 bg-purple-50 rounded-lg flex items-center justify-center mb-4 text-[#7d2ae8]">
                <Icon size={20} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-slate-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --- WHAT IT DOES --- */}
      {/* CHANGED (truthful marketing): each card matches a feature in the app today; plain cards per DESIGN.md */}
      <section className="py-24 bg-white" aria-labelledby="features-heading">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 id="features-heading" className="text-3xl md:text-5xl font-bold text-slate-900">
              What Reputul does
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-11 h-11 bg-purple-50 rounded-lg flex items-center justify-center mb-4 text-[#7d2ae8]">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
                <p className="text-slate-700">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FOUNDER'S OFFER --- */}
      <section className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7d2ae8] rounded-full mix-blend-multiply filter blur-[120px] opacity-20"></div>
        
        <div className="max-w-4xl mx-auto px-4 relative z-10 text-center">
          <div className="inline-block bg-[#7d2ae8]/20 text-[#cbb0f5] font-bold px-4 py-1.5 rounded-full text-sm mb-6 border border-[#7d2ae8]/30">
            Private beta
          </div>
          
          <h2 className="text-4xl md:text-5xl font-bold mb-8">
            Become a founding member
          </h2>
          
          <p className="text-xl text-slate-300 mb-12 max-w-2xl mx-auto">
            We're opening Reputul to a small group of local service businesses before our public launch. Join early and help shape it.
          </p>

          {/* CHANGED (truthful marketing): removed the spots counter and "50% off for life" (billing has no such discount) */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mb-12 text-left max-w-xl mx-auto">
            <ul className="space-y-4">
              {[
                "Talk directly with the founder about what you need",
                "Hands-on help getting set up",
                "Early access to new features"
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-300">
                  <CheckCircle className="text-[#cbb0f5] shrink-0 mt-1" size={18} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <button 
            onClick={scrollToWaitlist}
            className="text-white border-b border-[#7d2ae8] pb-0.5 hover:text-[#7d2ae8] transition-colors font-medium"
          >
            Join the waitlist
          </button>
        </div>
      </section>

      {/* --- FINAL CTA / WAITLIST FORM --- */}
      <section id="waitlist" className="py-24 bg-white relative">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-8 text-[#7d2ae8]">
            <Mail size={32} />
          </div>
          
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Join the waitlist
          </h2>
          <p className="text-slate-600 mb-8">
            Leave your email and we'll let you know when your spot is ready.
            <br />
            <span className="text-sm text-slate-500 mt-2 block">No spam. Unsubscribe anytime.</span>
          </p>

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="max-w-md mx-auto">
              <div className="flex flex-col gap-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full px-6 py-4 rounded-xl border-2 border-slate-200 text-slate-900 placeholder-slate-400 text-lg focus:ring-4 focus:ring-purple-100 focus:border-[#7d2ae8] focus:outline-none transition-all"
                  required
                  disabled={isLoading}
                />
                
                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center gap-2">
                     <ShieldAlert size={16} /> {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#7d2ae8] hover:bg-[#6020b0] text-white px-8 py-4 rounded-xl font-bold text-lg transition-all shadow-lg shadow-purple-200 hover:-translate-y-1 disabled:opacity-70 disabled:hover:translate-y-0"
                >
                  {isLoading ? "Securing Spot..." : "Join Private Beta"}
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-green-50 border border-green-100 rounded-2xl p-8 animate-fade-in">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
                <CheckCircle size={24} />
              </div>
              <h3 className="text-xl font-bold text-green-800 mb-2">You're on the list.</h3>
              <p className="text-green-700">
                We'll email you when your spot is ready.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* --- FOOTER (Updated for Twilio Compliance) --- */}
      <footer className="py-12 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          {/* Logo Section */}
          <div className="flex items-center gap-2 mb-6">
            <img 
              src="/assets/logos/reputul-logo.svg" 
              alt="Reputul" 
              className="h-8 w-auto grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all duration-300" 
            />
            <span className="text-xl font-bold text-slate-700">Reputul</span>
          </div>

          {/* Legal Links */}
          <div className="flex gap-8 mb-8 text-sm font-medium text-slate-500">
            <Link to="/privacy" className="hover:text-[#7d2ae8] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#7d2ae8] transition-colors">
              Terms of Service
            </Link>
          </div>

          {/* Copyright & Address for Twilio */}
          <div className="text-center text-slate-400 text-xs space-y-2">
            <p>&copy; 2026 Reputul, LLC. All rights reserved.</p>
            {/* CHANGED (truthful marketing): was a placeholder street address; keep it the same as OptInPolicy.jsx */}
            <p className="text-xs">Reputul, LLC · Denver, CO</p>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;