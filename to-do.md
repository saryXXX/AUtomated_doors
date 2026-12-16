
# Premium Automatic Doors E-Commerce Website
## Master Development Prompt

---

# 1. PROJECT OVERVIEW

Act as a Senior Frontend Engineer, Creative Developer, UI/UX Designer, and Motion Design Specialist.

Your mission is to design and develop a premium, modern, fully responsive e-commerce website for a company specializing in the sale, installation, and maintenance of automatic doors.

The company sells and provides solutions for automatic sliding doors, similar to the automatic entrance systems found in IKEA, Carrefour, shopping malls, hotels, airports, hospitals, commercial buildings, and other professional environments.

This must NOT look like a generic e-commerce template.

The final result should feel like a premium international industrial technology brand, combining:

- Apple's high-end product presentation.
- Modern architectural and industrial design.
- Sophisticated cinematic animations.
- Premium commercial product photography.
- An intuitive and conversion-oriented e-commerce experience.

Think of this as a website that sells engineering, technology, reliability, and architectural elegance.

# 2. DESIGN DIRECTION & BRAND IDENTITY

Establish a consistent visual identity across the entire website.

## Color Palette

Use the following palette as the foundation:

| Element | Color |
|---|---|
| Primary background | `#F5F4F0` |
| Secondary background | `#EAE9E4` |
| Primary text | `#171918` |
| Secondary text | `#737873` |
| Primary accent | `#B8C6B0` |
| Secondary accent | `#C7A77A` |
| Dark sections | `#171B19` |
| Borders | `#DADBD5` |

The design should predominantly use warm neutral colors, with green and metallic accents used strategically.

Avoid:

- Oversaturated colors.
- Generic bright blue technology themes.
- Excessive gradients.
- Excessive glassmorphism.
- Generic SaaS dashboard aesthetics.
- Unnecessary decorative elements.

## Typography

Create a coherent typography system.

Suggested fonts:

- Headings: Manrope or Sora.
- Body: Inter.
- Optional editorial accent: DM Sans.

Typography should be modern, architectural, clean, and confident.

Use:

- Large editorial headlines.
- Carefully controlled font weights.
- Generous whitespace.
- Strong typographic hierarchy.
- Restrained uppercase labels.
- Well-balanced line heights.

## Visual Language

Use:

- Large architectural photographs.
- Automatic sliding door installations.
- Close-up details of sensors, glass panels, aluminum frames, and motors.
- Clean product photography.
- Subtle technical diagrams.
- Precise geometric layouts.
- Asymmetric editorial compositions.

The overall aesthetic should communicate precision, sophistication, engineering, and trust.

# 3. SIGNATURE EXPERIENCE: CINEMATIC AUTOMATIC DOOR INTRO

This is the most important part of the project.

The website must start with an immersive automatic sliding door animation.

Do not create a conventional loading spinner or a simple logo fade-in.

## Initial Experience

When the visitor first enters the website:

1. Display a full-screen immersive scene.
2. Present two large automatic sliding glass doors in the center.
3. The doors should be positioned realistically, with a visible architectural frame.
4. Use realistic glass reflections, subtle shadows, and a sophisticated environment.
5. Place a minimal company logo or brand mark in the center or upper portion.
6. Display a short introductory message, such as:

   "Engineering seamless movement."

7. Animate the doors opening horizontally:
   - Left panel moves left.
   - Right panel moves right.
8. The animation should simulate the movement of real automatic sliding doors, with smooth acceleration and deceleration.
9. As the doors open, reveal the actual website homepage behind them.
10. Transition seamlessly into the hero section.

## Scroll-Driven Animation

Make the entrance experience interactive with scrolling.

The desired experience:

- At the beginning, the doors are completely closed.
- As the visitor scrolls, the doors progressively open.
- The background scene becomes visible through the opening.
- Once the doors are completely open, the homepage content is revealed.
- The transition should feel continuous, fluid, and intentional.

Use GSAP ScrollTrigger to synchronize the animation with scroll progress.

Important:

- Avoid making the introduction unnecessarily long.
- Do not prevent users from accessing the website.
- Provide a skip-intro option.
- Make the animation work on mobile and desktop.
- Respect `prefers-reduced-motion`.
- Ensure the intro does not replay unnecessarily when navigating between pages.

The intro should be a memorable brand signature.

# 4. HOMEPAGE STRUCTURE

Build a complete homepage with the following sections.

## A. Navigation

Create a premium, minimalist navigation bar.

Elements:

- Company logo.
- Home.
- Products.
- Solutions.
- Industries.
- About us.
- Contact.
- Search icon.
- Shopping cart icon.

Requirements:

- Transparent navigation over the initial hero.
- Smooth transition to a solid background when scrolling.
- Subtle hover interactions.
- Elegant dropdown menus.
- Mobile navigation with a sophisticated animated menu.

## B. Hero Section

A full-screen editorial hero section.

Headline suggestion:

"Movement, perfected."

Supporting text:

"Intelligent automatic door systems designed to connect spaces, elevate experiences, and redefine accessibility."

Include:

- Large cinematic photograph or video of an automatic glass entrance.
- Primary CTA: Explore our solutions.
- Secondary CTA: Discover our products.
- Subtle scroll indicator.
- Sophisticated entrance animations.

## C. Featured Products

Showcase the company's main products using premium product cards.

Initial product categories:

1. Automatic Sliding Doors.
2. Telescopic Sliding Doors.
3. Hermetic Doors.
4. Swing Automatic Doors.
5. Revolving Doors.
6. Industrial Automatic Doors.
7. Automatic Door Operators.
8. Access Control & Sensors.

Each product card should include:

- High-quality product image.
- Product name.
- Short description.
- Product category.
- View details action.
- Subtle hover animation.

Make the cards feel like premium product presentations, not generic online store listings.

## D. Solutions by Industry

Create a visually rich section showcasing the environments where automatic doors are used.

Industries:

- Retail and supermarkets.
- Shopping malls.
- Healthcare and hospitals.
- Hotels and hospitality.
- Airports and transportation.
- Corporate offices.
- Industrial facilities.

Use large images, editorial layouts, and smooth transitions.

## E. Why Choose Us?

Present the company's competitive advantages.

Suggested selling points:

- Intelligent automation.
- High-quality components.
- Energy efficiency.
- Safety and accessibility.
- Professional installation.
- Maintenance and technical support.

Use animated counters or visual statistics only when actual company data is available.

Never invent statistics or certifications.

## F. Featured Project Installations

Create a portfolio-style section showing automatic door installations.

Each project should have:

- Project photograph.
- Project name.
- Installation type.
- Industry.
- Short description.

Use an editorial grid or horizontally scrolling gallery.

## G. Technical Expertise

Create a section that demonstrates the technology behind the doors.

Include:

- Motion sensors.
- Safety sensors.
- Door motors.
- Control systems.
- Glass and aluminum profiles.
- Access control integrations.

Use technical illustrations and close-up imagery.

## H. Call to Action

A strong closing section.

Suggested headline:

"Let's open new possibilities."

Supporting text:

"Discover the right automatic door solution for your space."

Buttons:

- Request a quotation.
- Contact our experts.

## I. Footer

Include:

- Company logo.
- Short company description.
- Navigation links.
- Product categories.
- Contact information.
- Social media links.
- Legal information.
- Copyright.

# 5. E-COMMERCE FUNCTIONALITY

This is an actual product-selling website, not merely a corporate landing page.

Develop the frontend architecture to support:

- Product catalog.
- Product categories.
- Product filtering.
- Product search.
- Product detail pages.
- Product specifications.
- Product image galleries.
- Related products.
- Shopping cart.
- Quantity management.
- Wishlist.
- Product comparison.
- Request-a-quotation functionality.

Automatic doors are often sold through customized quotations rather than conventional fixed-price purchases.

Therefore, support two purchasing approaches:

### 1. Standard Products

Standard products and accessories can have prices and an add-to-cart experience.

### 2. Customized Automatic Door Systems

Customized systems should have a "Request a Quote" workflow.

For quotation requests, provide fields for:

- Customer name.
- Company name.
- Email.
- Phone number.
- Installation location.
- Product category.
- Project requirements.
- Additional message.

Build the frontend so it can later connect to a real backend and payment system.

Do not invent product prices, company contact details, or business information.

Use realistic sample data where actual company data is unavailable, and clearly separate demo content from production content.

# 6. ANIMATION & INTERACTION SYSTEM

Animations are a major part of this project.

Use a consistent animation language throughout the website.

## Recommended Animation Techniques

- GSAP timelines.
- GSAP ScrollTrigger.
- Framer Motion.
- Smooth scrolling.
- Text reveal animations.
- Image clipping and masking.
- Parallax effects.
- Staggered content entrances.
- Magnetic button interactions.
- Animated product galleries.
- Horizontal scrolling sections where appropriate.
- Smooth page transitions.

## Specific Animations

1. Automatic doors opening and closing.
2. Headline character and word reveals.
3. Images revealing through clipping masks.
4. Product cards appearing progressively.
5. Navigation transitions.
6. Animated section separators.
7. Subtle parallax backgrounds.
8. Smooth CTA hover states.
9. Interactive product image galleries.
10. Animated cart interactions.

Important animation rules:

- Every animation must serve a visual or functional purpose.
- Avoid animating everything simultaneously.
- Maintain smooth performance.
- Avoid scroll hijacking.
- Do not make scrolling feel sluggish.
- Keep animations consistent in speed and easing.
- Use GPU-friendly transforms whenever possible.
- Clean up GSAP ScrollTriggers and animation listeners correctly.

The website should feel fluid, not overloaded.

# 7. TECHNICAL STACK

First inspect the existing project and identify its framework, package manager, structure, and installed dependencies.

Do not overwrite or rebuild an existing project unnecessarily.

## Preferred Stack

- React.
- TypeScript.
- Vite or Next.js, depending on the existing project.
- Tailwind CSS.
- GSAP.
- GSAP ScrollTrigger.
- Framer Motion.
- Lucide React.
- React Router if using Vite.
- Zustand or Context API for cart state.
- Lenis for optional smooth scrolling.

Use reusable components and a clean architecture.

## Suggested Project Structure

```text
src/
  assets/
  components/
    layout/
    navigation/
    animations/
    products/
    sections/
    ui/
  pages/
  data/
  hooks/
  context/
  lib/
  styles/
  types/
```

Keep business data separate from UI components.

Create reusable components for:

- Navigation.
- Footer.
- Product cards.
- Product galleries.
- Buttons.
- Animated text.
- Scroll-triggered sections.
- Product filters.
- Shopping cart.
- Quote forms.

# 8. SKILLS TO INSTALL OR LOAD BEFORE DEVELOPMENT

Before implementation, check whether your coding environment supports downloadable skills or agent skill packages.

Prioritize finding and loading these skills:

## 1. scroll-craft

Focus:

- Advanced scroll-driven experiences.
- Scroll choreography.
- Parallax and scroll-linked interactions.
- Cinematic section transitions.

## 2. frontend-design

Focus:

- High-quality frontend design.
- Professional visual hierarchy.
- Responsive layouts.
- Modern component composition.

## 3. gsap-animation

Focus:

- GSAP timelines.
- ScrollTrigger.
- Advanced motion design.
- Animation performance.

## 4. web-design-guidelines

Focus:

- UI consistency.
- Accessibility.
- Responsive design.
- Design quality review.

## 5. react-best-practices

Focus:

- React architecture.
- Component optimization.
- Rendering performance.
- Maintainable TypeScript.

## 6. accessibility

Focus:

- WCAG considerations.
- Keyboard navigation.
- Screen reader compatibility.
- Reduced-motion support.

## 7. threejs / webgl

Focus:

- Realistic 3D environments.
- Lighting and materials.
- Camera animation.
- Interactive 3D automatic door experiences.

Only install Three.js-related skills if a genuine 3D automatic door experience is needed.

### Skill Installation Instructions

Do not assume these exact skill names exist in your environment.

Instead:

1. Search the available skill registry or trusted skill marketplace.
2. Verify each skill's source and contents.
3. Inspect its instructions before using it.
4. Install only relevant and reputable skills.
5. Avoid installing redundant or unrelated packages.

If a skill is unavailable, use the corresponding library documentation and implement the functionality directly.

# 9. RESPONSIVE DESIGN

The website must work flawlessly on:

- Large desktop screens.
- Standard desktop screens.
- Laptops.
- Tablets.
- Smartphones.

The opening door animation must be adapted to screen dimensions.

## Mobile Requirements

- Simplified door animation if necessary.
- Touch-friendly interactions.
- Optimized navigation.
- Properly scaled typography.
- Responsive product grids.
- No horizontal overflow.
- Reduced animation complexity on weaker devices.

# 10. PERFORMANCE & ACCESSIBILITY

Performance is not optional.

Requirements:

- Lazy-load below-the-fold images.
- Use optimized WebP or AVIF imagery.
- Avoid unnecessarily large video files.
- Prevent layout shifts.
- Optimize animation rendering.
- Minimize unnecessary React re-renders.
- Respect reduced-motion preferences.
- Maintain semantic HTML.
- Provide keyboard-accessible navigation.
- Include descriptive image alt text.
- Ensure sufficient color contrast.

Target excellent Lighthouse performance, accessibility, SEO, and best-practice scores.

# 11. DEVELOPMENT WORKFLOW

Do not immediately start coding without analyzing the project.

Follow this workflow.

## Phase 1 — Research and Planning

- Inspect the existing repository.
- Identify the framework and dependencies.
- Load relevant skills.
- Establish the visual design system.
- Define the animation architecture.
- Plan the component hierarchy.

## Phase 2 — Foundation

- Configure typography.
- Configure the color palette.
- Establish reusable UI components.
- Set up global styling.
- Implement the responsive navigation.

## Phase 3 — Signature Experience

- Build the automatic sliding door introduction.
- Implement the opening animation.
- Connect the animation to scrolling.
- Reveal the homepage behind the doors.
- Add skip-intro and accessibility support.

## Phase 4 — Homepage

- Implement all homepage sections.
- Add professional images.
- Implement scroll-triggered animations.
- Ensure visual consistency.

## Phase 5 — E-Commerce

- Build product listings.
- Build product detail pages.
- Implement search and filtering.
- Implement cart and wishlist.
- Build quotation request forms.

## Phase 6 — Quality Assurance

- Test all interactions.
- Test all responsive breakpoints.
- Check animation performance.
- Fix visual inconsistencies.
- Verify there are no console errors.
- Test accessibility and reduced-motion behavior.

# 12. FINAL EXPECTATIONS

The finished website must:

- Look like a premium international automatic door company.
- Have a memorable cinematic automatic door opening introduction.
- Use sophisticated scroll-driven storytelling.
- Have a consistent color palette and typography system.
- Feature high-quality architectural and industrial imagery.
- Have polished animations and micro-interactions.
- Include a complete e-commerce frontend.
- Be responsive across all devices.
- Have clean, maintainable, reusable code.
- Be ready for future backend integration.

Do not deliver a basic template.

Do not use generic placeholder gradients to compensate for missing imagery.

Do not create empty sections just to fill the page.

Do not stop after creating the homepage hero.

Do not sacrifice usability for animations.

## THE ULTIMATE OBJECTIVE

When a visitor opens the website, the automatic doors should open, and the experience should immediately communicate that this is a serious, premium, technologically advanced company specializing in intelligent automatic entrance systems.

The website should feel like the visitor is physically entering the company's world through its automatic doors, rather than simply visiting another online shop.

Start by inspecting the repository and preparing the implementation plan.

Then execute the project phase by phase, testing the result as you progress.
