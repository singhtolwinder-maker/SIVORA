import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Menu as MenuIcon, Phone, ShoppingBag, UserRound, X } from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { useShop } from "@/lib/shop";
import { lockBodyScroll } from "@/lib/scrollLock";

const menuGroups = [
  { title: "Prime Cuts", copy: "Dry-aged ribeye, filet mignon, tomahawk", price: "$58 – $145" },
  { title: "House Signatures", copy: "Lobster mac, Wagyu burger, hot chicken", price: "$22 – $36" },
  { title: "Starters & Sides", copy: "Truffle fries, onion rings, raw bar", price: "$12 – $18" },
  { title: "Dessert & Cellar", copy: "Cheesecake, bourbon list, pairings", price: "from $12" },
];

const navLinks = [
  { label: "Menu", href: "#menu", id: "menu" },
  { label: "Our Story", href: "#story", id: "story" },
  { label: "Gallery", href: "#gallery", id: "gallery" },
  { label: "Reviews", href: "#reviews", id: "reviews" },
  { label: "Contact", href: "#contact", id: "contact" },
];

const sectionIds = ["home", "menu", "story", "gallery", "reviews", "experiences", "contact"];

const drawerLinks = [
  { label: "Home", href: "#home" },
  ...navLinks.slice(0, 4),
  { label: "Experiences", href: "#experiences" },
  navLinks[4],
];

function useActiveSection() {
  const [active, setActive] = useState("home");

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const nodes = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: [0, 0.2, 0.5, 1] },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return active;
}

const linkClass =
  "group relative inline-flex items-center whitespace-nowrap px-3 py-2 text-[10.5px] font-medium uppercase tracking-[0.18em] text-stone transition-colors duration-300 hover:text-ink";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
  const { user, itemCount, openCart, openAccount } = useShop();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const unlock = lockBodyScroll();
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[60] transition-all duration-500 ease-silk ${
          scrolled
            ? "border-b border-ink/12 bg-white/95 backdrop-blur-md"
            : "border-b border-ink/10 bg-white/95 backdrop-blur-sm"
        }`}
      >
        <nav
          aria-label="Primary"
          className={`mx-auto flex w-full max-w-8xl items-center justify-between gap-5 px-5 transition-[height] duration-500 ease-silk sm:px-8 lg:px-12 ${
            scrolled ? "h-[4.25rem]" : "h-[5rem]"
          }`}
        >
          {/* Wordmark */}
          <a href="#home" className="group flex shrink-0 items-baseline gap-2" aria-label="SAVORA — home">
            <span className="font-serif text-[1.28rem] leading-none tracking-[0.26em] text-ink">
              SAVORA
            </span>
            <span className="size-1.5 translate-y-[-2px] rounded-full bg-rust" aria-hidden="true" />
            <span className="sr-only">Est. 2024</span>
          </a>

          {/* Desktop links: the full bar needs 1280px once labels stop wrapping,
              so 1024–1279 uses the drawer instead of a squeezed header. */}
          <div className="hidden items-center xl:flex">
            <NavigationMenu viewport={false} className="max-w-none flex-none">
              <NavigationMenuList className="flex-none">
                <NavigationMenuItem>
                  <NavigationMenuTrigger
                    className={`group h-auto gap-1.5 rounded-none bg-transparent px-3 py-2 text-[10.5px] font-medium uppercase tracking-[0.18em] hover:bg-transparent hover:text-ink focus:bg-transparent focus:text-ink data-[state=open]:bg-transparent data-[state=open]:text-ink ${
                      active === "menu" ? "text-ink" : "text-stone"
                    }`}
                  >
                    Menu
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="absolute left-1/2 top-full z-50 mt-3 w-[29rem] min-w-[29rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 border border-ink/15 bg-paper p-2 shadow-[0_40px_90px_-50px_rgba(25,23,18,0.5)] md:w-[29rem] md:min-w-[29rem]">
                    <div className="flex items-center justify-between px-4 pb-2.5 pt-3">
                      <span className="text-[9px] uppercase tracking-[0.24em] text-stone-soft">
                        Kitchen · 5 PM – 11:30 PM
                      </span>
                      <a
                        href="#menu"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-rust transition-colors hover:text-rust-deep"
                      >
                        Full menu
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </a>
                    </div>
                    <ul className="grid">
                      {menuGroups.map((group) => (
                        <li key={group.title}>
                          <NavigationMenuLink
                            href="#menu"
                            className="group flex w-full flex-row items-center justify-between gap-4 border-t border-ink/10 px-4 py-3.5 transition-colors duration-300 hover:bg-paper-2 focus:bg-paper-2"
                          >
                            <span className="flex flex-col">
                              <span className="font-serif text-[15px] text-ink transition-colors group-hover:text-rust">
                                {group.title}
                              </span>
                              <span className="mt-0.5 text-[11px] text-stone-soft">{group.copy}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] tabular tracking-wide text-stone-soft">
                              {group.price}
                            </span>
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>

            {navLinks.slice(1).map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={active === link.id ? "true" : undefined}
                className={`${linkClass} ${active === link.id ? "text-ink" : ""}`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 -bottom-px h-px origin-left bg-rust transition-transform duration-500 ease-silk ${
                    active === link.id ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </a>
            ))}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href="tel:+12125550184"
              className="hidden items-center gap-2 px-2 text-[11px] font-medium tracking-wide text-stone transition-colors duration-300 hover:text-ink xl:inline-flex"
            >
              <Phone className="size-3.5" aria-hidden="true" />
              (212) 555-0184
            </a>
            <button
              type="button"
              onClick={openCart}
              aria-label={itemCount > 0 ? `Your order, ${itemCount} items` : "Your order"}
              className="relative inline-flex size-10 items-center justify-center text-ink/80 transition-colors duration-300 hover:text-rust"
            >
              <ShoppingBag className="size-[18px]" aria-hidden="true" />
              {itemCount > 0 && (
                <span className="absolute right-0 top-0 inline-flex min-w-[16px] items-center justify-center rounded-full bg-rust px-1 text-[9px] font-semibold leading-[16px] text-paper">
                  {itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => (user ? openAccount() : openCart())}
              aria-label={user ? "Your account" : "Sign in"}
              className="hidden size-10 items-center justify-center text-ink/80 transition-colors duration-300 hover:text-rust sm:inline-flex"
            >
              <UserRound className="size-[18px]" aria-hidden="true" />
            </button>
            <a href="#reserve" className="btn-gold ml-2 hidden !px-5 !py-3 sm:inline-flex">
              Reserve
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              className="ml-1 inline-flex size-10 items-center justify-center text-ink transition-colors duration-300 hover:text-rust xl:hidden"
            >
              <MenuIcon className="size-6" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {/* Drawer — opens from the left so it reads as a printed contents page,
          distinct from the order drawer on the right. */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[80] xl:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
          >
            <div
              className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="absolute left-0 top-0 flex h-full w-[min(90vw,25rem)] flex-col overflow-y-auto bg-white"
            >
              <div className="flex items-center justify-between border-b border-ink/12 px-6 py-5">
                <span className="flex items-baseline gap-2">
                  <span className="font-serif text-base tracking-[0.26em] text-ink">SAVORA</span>
                  <span className="size-1.5 rounded-full bg-rust" aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex size-10 items-center justify-center text-ink/70 transition-colors hover:text-rust"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile" className="flex flex-col px-6 pt-4">
                {drawerLinks.map((link, i) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.04, duration: 0.4 }}
                    className="group flex items-baseline justify-between gap-4 border-b border-ink/10 py-4"
                  >
                    <span className="font-serif text-[1.7rem] font-light leading-none text-ink transition-colors group-hover:text-rust">
                      {link.label}
                    </span>
                    <span className="font-mono text-[9px] tracking-widest text-stone-soft">
                      0{i + 1}
                    </span>
                  </motion.a>
                ))}
              </nav>

              <div className="mt-auto px-6 pb-8 pt-8">
                <a href="#reserve" onClick={() => setOpen(false)} className="btn-gold w-full">
                  Reserve a Table
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (user) openAccount();
                    else openCart();
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 py-3 text-[10px] uppercase tracking-[0.22em] text-stone-soft transition-colors hover:text-ink sm:hidden"
                >
                  <UserRound className="size-3.5" aria-hidden="true" />
                  {user ? "Your account" : "Sign in"}
                </button>

                <div className="mt-6 space-y-1.5 border-t border-ink/12 pt-5 text-[11px] leading-relaxed text-stone-soft">
                  <p>Tue – Sun · 5:00 PM – 11:30 PM</p>
                  <a href="tel:+12125550184" className="block transition-colors hover:text-rust">
                    (212) 555-0184
                  </a>
                  <p>1428 Hudson Street, New York</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
