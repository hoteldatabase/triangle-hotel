import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { Badge } from "@/components/ui/badge";

export default function AboutUs() {
  const { t } = useLanguage();
  
  useEffect(() => {
    // Scroll to top when component mounts
    window.scrollTo(0, 0);
  }, []);
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-24 hero-gradient">
          <div className="container relative z-10 pt-20">
            <div className="text-center max-w-4xl mx-auto">
              <span className="section-subtitle text-luxury-light">
                {t.aboutUs.subtitle}
              </span>
              <h1 className="section-title text-white mb-6">
                {t.aboutUs.title}
              </h1>
              <p className="section-description text-white/90">
                {t.aboutUs.hero.description}
              </p>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy-light/80 to-primary/70" />
          <div className="absolute top-0 right-0 w-1/2 h-full opacity-20">
            <div className="absolute top-16 right-16 w-80 h-80 rounded-full bg-luxury/30 blur-3xl animate-pulse-slow" />
            <div className="absolute bottom-16 right-40 w-60 h-60 rounded-full bg-luxury-light/40 blur-3xl animate-float" />
          </div>
        </section>

        {/* Mission Section */}
        <section className="section bg-cream dark:bg-background">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center mb-16">
              <h2 className="section-title">{t.aboutUs.mission.title}</h2>
              <p className="section-description">{t.aboutUs.mission.description}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {t.aboutUs.mission.values.map((value, index) => (
                <div 
                  key={index} 
                  className="luxury-card p-8 text-center animate-fade-in hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-2"
                  style={{ animationDelay: `${(index + 1) * 150}ms` }}
                >
                  <h3 className="text-2xl font-bold mb-4 text-primary">{value.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* History Section */}
        <section className="section">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center mb-16">
              <h2 className="section-title">{t.aboutUs.history.title}</h2>
              <p className="section-description">{t.aboutUs.history.description}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {t.aboutUs.history.milestones.map((milestone, index) => (
                <div 
                  key={index} 
                  className="text-center animate-fade-in"
                  style={{ animationDelay: `${(index + 1) * 200}ms` }}
                >
                  <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
                    {milestone.year}
                  </Badge>
                  <h3 className="text-xl font-bold mb-3">{milestone.title}</h3>
                  <p className="text-muted-foreground">{milestone.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="section bg-warm-gray dark:bg-card">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center mb-16">
              <h2 className="section-title">{t.aboutUs.team.title}</h2>
              <p className="section-description">{t.aboutUs.team.description}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {t.aboutUs.team.members.map((member, index) => (
                <div 
                  key={index} 
                  className="luxury-card p-8 text-center animate-fade-in hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-2"
                  style={{ animationDelay: `${(index + 1) * 150}ms` }}
                >
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary to-luxury overflow-hidden">
                    <img 
                      src={`https://images.unsplash.com/photo-${1500000000000 + index * 100000}?w=200&h=200&fit=crop&crop=face`}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{member.name}</h3>
                  <p className="text-primary font-medium mb-4">{member.position}</p>
                  <p className="text-muted-foreground text-sm leading-relaxed">{member.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}