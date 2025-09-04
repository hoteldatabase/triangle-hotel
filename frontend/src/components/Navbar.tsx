
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X, User } from "lucide-react";
import { cn } from "@/lib/utils";
import ThemeToggle from "./ThemeToggle";
import LanguageSelector from "./LanguageSelector";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Navbar({ forceGlassy = false }: { forceGlassy?: boolean }) {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  
  
  const navLinks = [
    { name: t.nav.home, path: "/" },
    { name: t.nav.apartments, path: "/rooms" },
    { name: t.nav.amenities, path: "/amenities" },
    { name: t.nav.gallery, path: "/gallery" },
    { name: t.nav.aboutUs, path: "/about-us" },
    { name: t.nav.contact, path: "/contact" }
  ];

  useEffect(() => {
    let lastScrollY = window.scrollY;
    
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const isScrolled = currentScrollY > 20;
      
      
      // Hide navbar when scrolling down, show when scrolling up
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setHidden(true);
      } else if (currentScrollY < lastScrollY) {
        setHidden(false);
      }
      
      if (isScrolled !== scrolled) {
        setScrolled(isScrolled);
      }
      
      lastScrollY = currentScrollY;
    };
    
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrolled]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);
  
  return (
    <>
      <header className={cn("fixed top-0 left-0 right-0 z-50 transition-all duration-500", 
        (scrolled || forceGlassy) ? "backdrop-blur-xl liquid-shine bg-white/60 dark:bg-card/50 py-2 shadow-xl border border-white/20 dark:border-white/10 scale-[0.98] mx-2 mt-2 rounded-2xl" : "bg-transparent py-5",
        hidden ? "-translate-y-full" : "translate-y-0",
        // Hide navbar when mobile menu is open
        mobileMenuOpen ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
      )}>
        <nav className="container flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className={cn("text-2xl font-bold transition-all duration-500", (scrolled || forceGlassy) ? "text-primary scale-90" : "text-gradient")}>Triangle Hotel</div>
            <LanguageSelector />
          </div>

          {/* Desktop Navigation */}
          <ul className="hidden md:flex space-x-6">
            {navLinks.map(link => <li key={link.name} className="relative">
                <Link to={link.path} className={cn("font-medium transition-all duration-300 hover:text-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:w-0 after:bg-gradient-to-r after:from-primary after:to-luxury after:transition-all after:duration-300 hover:after:w-full", (scrolled || forceGlassy) && "text-sm")}> 
                  {link.name}
                </Link>
              </li>)}
          </ul>

          <div className="hidden md:flex items-center space-x-2">
            <Button asChild variant="ghost" size="icon" className="rounded-full hover:bg-primary/10">
              <Link to="/auth" title="Staff Login">
                <User className="h-5 w-5" />
              </Link>
            </Button>
            <ThemeToggle />
            <Button asChild className={cn("btn-primary shadow-lg transition-all duration-300", (scrolled || forceGlassy) && "scale-90")}>
              <Link to="/booking">{t.nav.bookNow}</Link>
            </Button>
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden flex items-center space-x-2">
            <Button asChild variant="ghost" size="icon" className="rounded-full hover:bg-primary/10">
              <Link to="/auth" title="Staff Login">
                <User className="h-5 w-5" />
              </Link>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="rounded-full">
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </nav>
      </header>

      {/* Mobile Menu Overlay */}
      <div 
        className={cn(
          "fixed inset-0 z-40 transition-all duration-300 ease-in-out md:hidden",
          mobileMenuOpen 
            ? "opacity-100 pointer-events-auto" 
            : "opacity-0 pointer-events-none"
        )}
        onClick={() => setMobileMenuOpen(false)}
      >
        {/* Backdrop with blur */}
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        
        {/* Mobile Sidebar */}
        <div 
          className={cn(
            "absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-card/95 backdrop-blur-xl border-r border-border/50 shadow-2xl transition-transform duration-300 ease-in-out",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border/50">
              <div className="text-xl font-bold text-primary">Triangle Hotel</div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setMobileMenuOpen(false)} 
                className="rounded-full hover:bg-primary/10"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Navigation Links */}
            <div className="flex-1 p-6">
              <ul className="space-y-4">
                {navLinks.map(link => (
                  <li key={link.name}>
                    <Link 
                      to={link.path} 
                      className="flex items-center px-4 py-3 text-lg font-medium transition-all duration-200 hover:bg-primary/10 hover:text-primary rounded-lg group"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span className="relative">
                        {link.name}
                        <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-luxury transition-all duration-300 group-hover:w-full" />
                      </span>
                    </Link>
                  </li>
                ))}
                
                {/* Staff Login */}
                <li className="pt-4 border-t border-border/50">
                  <Link 
                    to="/auth" 
                    className="flex items-center px-4 py-3 text-lg font-medium transition-all duration-200 hover:bg-primary/10 hover:text-primary rounded-lg group"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User className="mr-3 h-5 w-5" />
                    <span>Staff Login</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-border/50 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Language</span>
                <LanguageSelector />
              </div>
              <Button asChild className="w-full btn-primary">
                <Link to="/booking" onClick={() => setMobileMenuOpen(false)}>
                  {t.nav.bookNow}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
