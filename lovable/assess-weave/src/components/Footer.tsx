const Footer = () => {
  return (
    <footer className="border-t border-border bg-background py-4 px-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-2 text-sm text-muted-foreground">
        <p>© 2026 DataTools Pro. All rights reserved.</p>
        <div className="flex gap-6">
          <a href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</a>
          <a href="/contact" className="hover:text-foreground transition-colors">Contact Us</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
