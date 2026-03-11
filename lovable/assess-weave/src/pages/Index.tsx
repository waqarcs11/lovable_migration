import { Button } from "@/components/ui/button";
import { ArrowRight, Target, BarChart3, BookOpen, ChevronRight, Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import chessHero from "@/assets/chess-hero.jpg";
import dtpLogo from "@/assets/DTP_whitetext.svg";
import featureStrategy from "@/assets/feature-strategy.png";
import featureInitiatives from "@/assets/feature-initiatives.png";
import featurePlaybook from "@/assets/feature-playbook.png";

const features = [
  {
    id: "assessment",
    icon: Target,
    title: "Strategy Assessment",
    description: "The Strategy Assessment provides a structured, multi-dimensional view of your analytics capabilities across seven critical dimensions.",
    bullets: [
      "Establish a clear baseline of current capabilities",
      "Identify gaps and misalignment without assigning blame",
      "Create a shared understanding of strengths, risks, and priorities",
    ],
    footer: "This assessment doesn't score you to judge you — it gives you language, structure, and evidence to support better strategic conversations.",
    image: featureStrategy,
  },
  {
    id: "initiatives",
    icon: BarChart3,
    title: "Initiatives and Challenges",
    description: "Initiatives and Challenges connects analytics work directly to the business problems it is meant to solve.",
    bullets: [
      "Define initiatives in the context of real business challenges",
      "Prioritize work based on impact, not urgency or opinion",
      "Track progress and outcomes in a way leadership can understand",
    ],
    footer: "This module ensures analytics effort is explicitly tied to business value, not buried in backlogs or disconnected roadmaps.",
    image: featureInitiatives,
  },
  {
    id: "playbook",
    icon: BookOpen,
    title: "Playbooks",
    description: "Playbooks provide proven methodologies, patterns, and guiding principles for executing analytics initiatives effectively.",
    bullets: [
      "Apply consistent thinking without rigid prescriptions",
      "Avoid common failure modes seen across analytics transformations",
      "Accelerate decision-making while respecting organizational context",
    ],
    footer: "Playbooks support execution — without dictating solutions.",
    image: featurePlaybook,
  },
];

const whatItIs = [
  "A structured way to assess analytics capabilities across people, data, process, technology, and AI",
  "A set of organizing principles to connect initiatives to business challenges",
  "A shared language for communicating impact across teams and leadership",
];

const whatItIsNot = [
  "A tool that tells you what to do",
  "A rigid maturity model with prescribed answers",
  "A replacement for your team's judgment or expertise",
];

const whoIsFor = [
  "Heads of Data, Analytics, and RevOps",
  "Leaders expected to justify analytics investment and impact",
  "Teams navigating growth, reorganization, or executive scrutiny",
  "Organizations preparing for AI initiatives without confidence in their foundation",
];

const outcomes = [
  "A clear picture of where they stand and why",
  "A defensible way to prioritize initiatives",
  "A shared narrative that aligns teams and leadership",
  "A repeatable process for tracking progress over time",
];

const Index = () => {
  const navigate = useNavigate();
  const [activeFeature, setActiveFeature] = useState(0);

  return (
    <div className="min-h-screen w-full bg-background relative overflow-hidden">
      {/* Header - Positioned over hero */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-6 lg:px-12">
        <div className="flex items-center">
          <img 
            src={dtpLogo} 
            alt="DataTools Pro Logo" 
            className="h-12 lg:h-14 w-auto"
          />
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate("/auth")} 
            className="flex items-center gap-1.5 text-white font-medium hover:text-white/80 transition-colors"
          >
            Login
          </button>
          <Button
            size="sm"
            onClick={() => navigate("/auth?mode=signup")}
            className="bg-[hsl(172,66%,50%)] hover:bg-[hsl(172,66%,45%)] text-slate-900 font-semibold"
          >
            Sign Up
          </Button>
        </div>
      </header>
      
      {/* SECTION 1: HERO */}
      <section className="relative min-h-[85vh] flex items-center justify-center">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img 
            src={chessHero} 
            alt="" 
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/60" />
        </div>
        
        {/* Hero Content - Centered */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-center text-center">
          <div className="max-w-3xl">
            {/* Eyebrow */}
            {/* Headline */}
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight leading-tight mb-6 [text-shadow:_0_4px_24px_rgba(0,0,0,0.9),_0_2px_8px_rgba(0,0,0,0.95)]">
              <span className="text-[hsl(172,66%,50%)]">
                Clarity is non-negotiable
              </span>
              <br />
              <span className="text-white">
                when explaining the value of your data, analytics and AI.
              </span>
            </h1>
            
            {/* Subheadline */}
            <p className="text-base md:text-lg text-white/90 leading-relaxed mb-8 [text-shadow:_0_2px_12px_rgba(0,0,0,0.9)]">
              DataTools Pro helps data and analytics leaders assess where they stand, align initiatives to real business challenges, and clearly communicate impact — without prescribing answers or forcing one-size-fits-all frameworks.
            </p>
            
            {/* CTA */}
            <Button 
              size="lg" 
              onClick={() => navigate("/auth?mode=signup")} 
              className="text-lg px-10 py-6 bg-[hsl(172,66%,50%)] hover:bg-[hsl(172,66%,45%)] text-slate-900 font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              Start Free Strategy Assessment
            </Button>
            
            {/* Reassurance */}
            <p className="text-sm text-white/60 mt-4 [text-shadow:_0_2px_8px_rgba(0,0,0,0.8)]">
              Complete your first assessment in under 15 minutes. No credit card. No sales trap.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content - White/Light Background */}
      <main className="relative z-10 w-full bg-background">
        
        {/* SECTION 2: PROBLEM CONTEXT */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-6 lg:px-12 max-w-6xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
                  Teams aren't failing. They're struggling to explain their value.
                </h2>
                <div className="space-y-6 text-muted-foreground text-lg leading-relaxed">
                  <p>
                    AI, Analytics, and data costs grow every year, yet many teams still face the same questions from leadership:
                  </p>
                  <ul className="space-y-2 pl-4 italic text-foreground/80">
                    <li>Why does this matter?</li>
                    <li>What impact are we actually driving?</li>
                    <li>Where should we focus next?</li>
                  </ul>
                  <p>
                    The problem isn't effort or talent or technology.<br />
                    It's the lack of a shared structure to assess capabilities, connect initiatives to real business challenges, and communicate progress in a way executives trust.
                  </p>
                  <p className="font-medium text-foreground">
                    DataTools Pro exists to solve that problem.
                  </p>
                </div>
              </div>
              <div className="aspect-video rounded-xl overflow-hidden shadow-lg">
                <iframe
                  src="https://www.youtube.com/embed/yuh4ve-zcN0"
                  title="DataTools Pro Overview"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: WHAT THIS IS / WHAT THIS ISN'T */}
        <section className="py-20">
          <div className="container mx-auto px-6 lg:px-12 max-w-6xl">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-center text-foreground">
              Designed for ascending professionals in data, analytics, and AI roles.
            </h2>
            <p className="text-center text-lg text-muted-foreground mb-4 font-semibold">
              DataTools Pro is built for:
            </p>
            <p className="text-center text-lg text-muted-foreground mb-12">
              Anyone who wants to shift their role from tactical to strategic.
            </p>
            
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
              {/* What it IS */}
              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-8">
                <h3 className="text-lg font-semibold text-primary mb-6 flex items-center gap-2">
                  <Check className="h-5 w-5" />
                  What DataTools Pro is
                </h3>
                <ul className="space-y-4">
                  {whatItIs.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-muted-foreground">
                      <span className="text-primary mt-1 flex-shrink-0">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* What it ISN'T */}
              <div className="bg-muted/50 border border-border rounded-2xl p-8">
                <h3 className="text-lg font-semibold text-muted-foreground mb-6 flex items-center gap-2">
                  <X className="h-5 w-5" />
                  What DataTools Pro is not
                </h3>
                <ul className="space-y-4">
                  {whatItIsNot.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-muted-foreground">
                      <span className="mt-1 flex-shrink-0">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            
            <p className="text-center text-muted-foreground mt-10 max-w-3xl mx-auto text-lg">
              Think of it as the tools and structure — not the advice — that make better decisions and clearer conversations possible.
            </p>
          </div>
        </section>

        {/* SECTION 4: THREE PILLARS */}
        <section className="py-20 bg-muted/30" aria-labelledby="features-heading">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <h2 id="features-heading" className="text-2xl md:text-3xl font-bold mb-4 text-foreground">
                Three Pillars of Analytics Excellence
              </h2>
              <p className="text-lg text-muted-foreground">
                A practical system designed to help data teams gain clarity, align effort, and demonstrate impact over time.
              </p>
            </div>

            {/* Interactive Feature Display */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start max-w-7xl mx-auto">
              {/* Left: Feature Tabs */}
              <div className="lg:col-span-5 space-y-2" role="tablist" aria-label="Product features">
                {features.map((feature, index) => {
                  const Icon = feature.icon;
                  const isActive = activeFeature === index;
                  
                  return (
                    <article 
                      key={feature.id}
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`panel-${feature.id}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setActiveFeature(index)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveFeature(index);
                        }
                      }}
                      className={`
                        cursor-pointer transition-all duration-300 rounded-xl p-5
                        border-l-4 
                        ${isActive 
                          ? 'border-l-primary bg-background shadow-sm' 
                          : 'border-l-transparent hover:bg-background/50'
                        }
                      `}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`
                          p-2.5 rounded-lg shrink-0 transition-colors
                          ${isActive ? 'bg-primary/10' : 'bg-muted'}
                        `}>
                          <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className={`font-semibold text-lg ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                              {feature.title}
                            </h3>
                            <ChevronRight className={`
                              h-5 w-5 transition-transform duration-300
                              ${isActive ? 'rotate-90 text-primary' : 'text-muted-foreground/50'}
                            `} />
                          </div>
                          
                          {/* Description */}
                          <p className={`
                            mt-2 text-sm text-muted-foreground leading-relaxed
                            transition-all duration-300
                            ${isActive ? 'opacity-100 max-h-96' : 'opacity-0 max-h-0 overflow-hidden lg:opacity-100 lg:max-h-96 sr-only lg:not-sr-only'}
                          `}>
                            {feature.description}
                          </p>
                          
                          {/* Bullets */}
                          <ul 
                            className={`
                              mt-3 space-y-1.5 text-sm text-muted-foreground
                              transition-all duration-300
                              ${isActive ? 'opacity-100 max-h-96' : 'opacity-0 max-h-0 overflow-hidden sr-only'}
                            `}
                            aria-hidden={!isActive}
                          >
                            {feature.bullets.map((bullet, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-primary mt-1">•</span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                          
                          {/* Footer */}
                          <p className={`
                            mt-4 text-xs text-muted-foreground/80 italic
                            transition-all duration-300
                            ${isActive ? 'opacity-100 max-h-20' : 'opacity-0 max-h-0 overflow-hidden sr-only'}
                          `}>
                            {feature.footer}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Right: Demo Preview Area */}
              <div className="lg:col-span-7">
                <div className="bg-primary/10 rounded-2xl p-4 lg:p-6">
                  {features.map((feature, index) => (
                    <div
                      key={feature.id}
                      id={`panel-${feature.id}`}
                      role="tabpanel"
                      aria-labelledby={feature.id}
                      aria-hidden={activeFeature !== index}
                      className={activeFeature === index ? 'block' : 'hidden'}
                    >
                      <div className="rounded-xl overflow-hidden shadow-lg border border-border">
                        <img 
                          src={feature.image} 
                          alt={`${feature.title} interface preview`}
                          className="w-full h-auto"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: WHO THIS IS FOR */}
        <section className="py-20">
          <div className="container mx-auto px-6 lg:px-12 max-w-4xl">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center text-foreground">
              Designed for data leaders under real pressure.
            </h2>
            <div className="bg-card border border-border rounded-2xl p-8">
              <p className="text-muted-foreground mb-6">DataTools Pro is built for:</p>
              <ul className="space-y-3">
                {whoIsFor.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-foreground">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-muted-foreground italic border-t border-border pt-6">
                If you're being asked to explain impact, prioritize work, and defend decisions — this platform was built for you.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 6: OUTCOME-ORIENTED VALUE */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-6 lg:px-12 max-w-4xl text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
              What you gain isn't answers — it's control.
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {outcomes.map((item, i) => (
                <div key={i} className="bg-background border border-border rounded-xl p-5 text-left flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-foreground">{item}</span>
                </div>
              ))}
            </div>
            <p className="text-lg text-muted-foreground">
              Not certainty. Not prescriptions.<br />
              <span className="font-medium text-foreground">Clarity, credibility, and momentum.</span>
            </p>
          </div>
        </section>

        {/* SECTION 7: FINAL CTA */}
        <section className="py-24">
          <div className="container mx-auto px-6 lg:px-12 max-w-4xl text-center">
            <div className="bg-card rounded-2xl p-8 lg:p-12 shadow-sm border border-border">
              <h3 className="text-2xl md:text-3xl font-bold mb-4 text-foreground">
                Ready to bring clarity to your AI, analytics, and data strategy?
              </h3>
              <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                Join data leaders using DataTools Pro to assess capabilities, align initiatives, and communicate impact with confidence.
              </p>
              <Button 
                size="lg" 
                onClick={() => navigate("/auth?mode=signup")} 
                className="gap-3 text-lg px-10 py-6 bg-primary hover:bg-primary/90 shadow-lg transition-all duration-300 hover:scale-105"
              >
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Button>
              <p className="text-sm text-muted-foreground mt-4">
                Complete your first Strategy Assessment in under 15 minutes.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
