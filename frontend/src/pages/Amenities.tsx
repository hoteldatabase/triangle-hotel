
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { Heart, Dumbbell, Waves, Activity, Utensils, Wine, Coffee, Clock, Car, Plane, Car as CarIcon, MapPin, TreePine, Users, Music, BookOpen } from "lucide-react";

export default function Amenities() {
  const { t } = useLanguage();
  
  useEffect(() => {
    // Scroll to top when component mounts
    window.scrollTo(0, 0);
  }, []);
  
  // Helper function to get the appropriate icon for each amenity
  const getIcon = (categoryName: string, index: number) => {
    const icons = {
      wellness: [<Heart key={0} />, <Dumbbell key={1} />, <Waves key={2} />, <Activity key={3} />],
      dining: [<Utensils key={0} />, <Coffee key={1} />, <Wine key={2} />, <Clock key={3} />],
      services: [<Clock key={0} />, <Plane key={1} />, <CarIcon key={2} />, <MapPin key={3} />],
      entertainment: [<TreePine key={0} />, <Users key={1} />, <Music key={2} />, <BookOpen key={3} />]
    };
    
    return icons[categoryName as keyof typeof icons]?.[index] || <Coffee />;
  };
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-24 hero-gradient">
          <div className="container relative z-10 pt-20">
            <div className="text-center max-w-4xl mx-auto">
              <span className="section-subtitle text-luxury">
                Triangle Hotel
              </span>
              <h1 className="section-title text-white mb-6">
                {t.amenitiesPage.title}
              </h1>
              <p className="section-description text-white/90">
                {t.amenitiesPage.subtitle}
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
        
        {/* Description Section */}
        <section className="section bg-cream dark:bg-background">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center">
              <p className="text-xl text-muted-foreground leading-relaxed">
                {t.amenitiesPage.description}
              </p>
            </div>
          </div>
        </section>
        
        {/* Categories Sections */}
        {Object.keys(t.amenitiesPage.categories).map((category, categoryIndex) => {
          const categoryData = t.amenitiesPage.categories[category as keyof typeof t.amenitiesPage.categories];
          const isEven = categoryIndex % 2 === 0;
          
          return (
            <section key={category} className={`section ${isEven ? 'bg-warm-gray dark:bg-card' : 'bg-background'}`}>
              <div className="container">
                <div className="text-center max-w-4xl mx-auto mb-16">
                  <span className="section-subtitle">Premium Amenities</span>
                  <h2 className="section-title">
                    {categoryData.title}
                  </h2>
                  <p className="section-description">
                    {categoryData.description}
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {categoryData.items.map((item, index) => (
                    <div 
                      key={index} 
                      className="luxury-card p-8 text-center animate-fade-in group hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-2"
                      style={{ animationDelay: `${(index + 1) * 150}ms` }}
                    >
                      <div className="mb-6 p-4 rounded-full bg-primary/10 text-primary mx-auto w-fit group-hover:bg-primary group-hover:text-white transition-all duration-300">
                        {getIcon(category, index)}
                      </div>
                      <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors duration-300">{item.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
        
        {/* Gallery Section */}
        <section className="section bg-cream dark:bg-background">
          <div className="container">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <span className="section-subtitle">Visual Experience</span>
              <h2 className="section-title">
                {t.gallery.title}
              </h2>
              <p className="section-description">
                {t.gallery.subtitle}
              </p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div 
                  key={index} 
                  className="aspect-square rounded-xl overflow-hidden shadow-xl transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-primary/20"
                >
                  <img 
                    src={`https://images.unsplash.com/photo-${1550000000000 + index * 100000}?w=500&h=500&fit=crop`}
                    alt={`Amenity ${index + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                  />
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
