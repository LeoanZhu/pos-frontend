import { Link } from 'react-router-dom';

const FEATURES = [
  {
    icon: '🍽️',
    title: 'Easily Take Orders',
    body: 'A tap to add menu grid, live totals, discounts, and tips! Organized tabs to find menu items easily! Staff only notes for private comments!',
  },
  {
    icon: '📶',
    title: 'Works Offline',
    body: 'Lost internet mid order? Cash payments and order taking features stays available, and everything syncs automatically the moment you\'re back online.',
  },
  {
    icon: '📷',
    title: 'Scan Menus with Your Camera',
    body: 'Photograph a menu and let the application read it for you! Item names and prices extracted automatically, ready to review and confirm.',
  },
  {
    icon: '⚡',
    title: 'Real Time Across Every Terminal',
    body: 'Ring up a sale on one screen, see it update instantly everywhere else, no refreshing, no waiting.',
  },
  {
    icon: '🌐',
    title: 'Online Ordering Built In',
    body: 'Give customers a link to order and pay online. Orders land right on the register, ready for the kitchen!',
  },
  {
    icon: '📊',
    title: 'Reports That Make Sense',
    body: 'See what sold, when, and how it was paid for, with one click to close out the day and export everything to a spreadsheet.',
  },
];

const SCREENSHOTS = [
  { src: '/screenshot-order.png', alt: 'Taking an order' },
];

export default function Landing() {
  return (
    <div className="landing-page">
      <div className="landing-hero">
        <div className="landing-hero-shape" />
        <div className="landing-hero-content">
          <div className="landing-badge">POS System</div>
          <h1>RegisterOS</h1>
          <p className="landing-tagline">
            A point of sale system built for takeout restaurants. Scroll down to see more features!
          </p>
          <div className="landing-cta-row">
            <Link to="/signin"><button className="primary">Sign In</button></Link>
            <Link to="/signup"><button>Create Account</button></Link>
          </div>
          <p className="landing-demo-note">
            Or explore with a demo account — <strong>demo@registeros.app</strong> / <strong>demo1234</strong>
          </p>
        </div>
      </div>

      <div className="landing-section landing-section-alt">
        <h2>See it in action</h2>
        <div className="landing-screenshot-row">
          {SCREENSHOTS.map((s) => (
            <div key={s.src} className="landing-screenshot-frame">
              <img src={s.src} alt={s.alt} />
            </div>
          ))}
        </div>
      </div>

      <div className="landing-section">
        <h2>What it does</h2>
        <div className="landing-feature-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="landing-feature-card">
              <div className="landing-feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </div>

</div>
  );
}