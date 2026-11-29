# PETUNYA DOMINION
## AAA Strategy Game — Main Menu & UI Asset System Implementation

### 1. Primary objective

Completely redesign and modernize the existing Petunya game interface into a premium, production-quality grand-strategy game experience under the new official branding:

**PETUNYA DOMINION**

Existing website:
https://petunya-wars.vercel.app/

The game belongs to the grand-strategy, city-building, economic simulation, territorial expansion and empire-management genre.

Its visual quality should be comparable to established commercial PC strategy games such as Anno 1800, Civilization VI, Age of Empires IV, Total War and Victoria 3, while maintaining a completely independent and recognizable visual identity.

Do not directly copy another game's protected graphical assets or branding.

The final interface must feel like a professionally developed PC game that runs inside a browser, not a conventional website or web application.

### 2. Reference images — mandatory

Use all supplied Petunya Dominion graphical references as the primary source of truth:

- Approved gold PETUNYA DOMINION wordmark.
- Standalone imperial petunia seal.
- Cinematic historical harbor main menu concept.
- Primary and secondary button sprite sheet.
- Menu components and graphical UI asset sheet.
- Imperial gold frames.
- Burgundy banners.
- Dark textured navy materials.
- Decorative dividers and ornaments.

Analyze these images carefully before implementing any visual components.

Match their visual appearance as closely as possible, ideally 1:1 where the approved artwork is directly reusable.

Pay particular attention to:

- Silhouettes and proportions.
- Beveled metallic edges.
- Gold gradients.
- Engraved surface details.
- Dark material textures.
- Border thickness.
- Corner geometry.
- Lighting direction.
- Highlight intensity.
- Decorative symmetry.
- Typography hierarchy.
- Spacing and alignment.

Do not replace supplied artwork with generic CSS approximations when the actual graphical asset can be used.

If the supplied images are insufficient for a specific component, generate or reconstruct the missing asset following the same visual language.

### 3. Existing project preservation

Before modifying the project:

1. Inspect the existing repository and frontend architecture.
2. Identify the current frameworks, dependencies and game engine.
3. Identify all existing menu actions, navigation routes and game-state systems.
4. Review authentication, saved games, multiplayer functionality and settings.
5. Locate existing assets and reusable components.
6. Establish which components require visual replacement.

Preserve all working functionality.

Do not replace the existing application architecture unnecessarily.

Do not create nonfunctional menu options or simulate implemented features with fake data.

The redesign should be an extension of the actual game, not an isolated demonstration page.

### 4. Art direction

The Petunya Dominion identity should combine:

- Historical realism.
- Imperial sophistication.
- Maritime exploration.
- Territorial expansion.
- Economic prosperity.
- Political authority.
- Historical craftsmanship.

Visual balance:

- 65% historical authenticity.
- 25% cinematic presentation.
- 10% imperial ornamentation.

Avoid:

- Excessive crowns and castles.
- Random medieval decorations.
- Overly complicated heraldic elements.
- Generic fantasy MMORPG aesthetics.
- Excessive golden glow.
- Artificial lens flares.
- Neon colors.
- Futuristic glassmorphism.
- Generic dashboard styling.
- Standard SaaS components.
- Excessively rounded corners.
- Emoji-based game icons.
- Unnecessary graphical clutter.

The interface must communicate craftsmanship, depth and intentional design.

### 5. Brand design tokens

Create a centralized theme system using the following initial design tokens.

```css
:root {
  --pd-navy: #0A1721;
  --pd-navy-deep: #050D14;
  --pd-navy-surface: #14232E;

  --pd-gold: #C89A4B;
  --pd-gold-light: #F5CE85;
  --pd-gold-dark: #69431E;
  --pd-gold-muted: #9A783F;

  --pd-burgundy: #651D2D;
  --pd-burgundy-dark: #310C16;

  --pd-ivory: #F0E2C5;
  --pd-text-primary: #EDE1CD;
  --pd-text-secondary: #B6AD9D;
  --pd-text-disabled: #686762;

  --pd-success: #708C58;
  --pd-danger: #9F3939;

  --pd-shadow: rgba(0, 0, 0, 0.65);

  --pd-transition-fast: 120ms;
  --pd-transition-normal: 220ms;
  --pd-transition-cinematic: 600ms;
}
```

Refine these values after inspecting the approved reference images.

Gold should indicate craftsmanship, selection, authority and importance rather than being used indiscriminately.

### 6. Mandatory layered graphical asset methodology

Implement the UI using professional game-development asset composition techniques.

Every complex graphical component must be decomposed into reusable layers wherever technically practical.

A primary menu button should consist of:

- Contact shadow layer.
- Base silhouette.
- Dark interior surface.
- Material texture.
- Metallic outer frame.
- Inner beveled frame.
- Optional decorative ornaments.
- Hover illumination overlay.
- Active selection overlay.
- Pressed-state shading.
- Live text.
- Independent icon.
- Accessibility focus indicator.

Do not bake button labels into generated images.

All text must be rendered dynamically through the frontend so it supports localization, scaling, accessibility and future content changes.

Button states should reuse identical geometry to prevent visual shifting during transitions.

Implement the following states:

- Default.
- Hover.
- Focused.
- Pressed.
- Selected.
- Disabled.
- Loading.
- Locked, where relevant.

The graphical system should support replacing individual layers without rebuilding the entire component.

### 7. Image generation workflow

If existing graphical assets do not cover all necessary interface components, use an available image-generation capability.

If the development environment provides access to image generation through an existing subscription, authorized connector or supported built-in image-generation tool, utilize that capability where appropriate.

Do not assume that a ChatGPT or other consumer subscription automatically includes programmatic API access.

Do not purchase additional credits, upgrade subscriptions or activate paid API services without explicit authorization.

If direct generation is unavailable, prepare precise generation prompts and continue implementation with existing assets or clearly identified temporary replacements.

For every generated asset:

1. Use the approved Petunya Dominion graphical references.
2. Maintain consistent lighting and material treatment.
3. Generate isolated components.
4. Prefer genuine transparent backgrounds.
5. Avoid environmental scenery.
6. Avoid embedded text.
7. Avoid unnecessary visual effects.
8. Preserve precise geometry.
9. Maintain generous transparent padding during generation.
10. Export and process each component independently.

Do not treat an AI-generated sprite sheet as automatically production-ready.

Inspect and clean the generated assets before integration.

### 8. Master image-generation art direction

Use the following reusable prompt prefix for generating UI components:

> Production-quality historical grand-strategy video game interface asset for PETUNYA DOMINION. Premium antique gold metalwork with precisely beveled and engraved edges, deep imperial navy textured leather or painted metal interior, restrained royal burgundy accents, subtle historical craftsmanship, realistic material rendering, controlled metallic highlights, refined symmetrical geometry, front-facing orthographic presentation, clean isolated silhouette, consistent soft lighting from the upper left, professional commercial strategy game UI, designed for real interactive game interfaces, no embedded text, no watermark, no environmental scenery, transparent background, high-resolution production asset.

Append component-specific instructions to this prefix.

### 9. Primary button generation specification

Generate a horizontally oriented primary strategy-game menu button.

The button should have:

- Wide rectangular interior.
- Subtly angular ornamental corners.
- Antique-gold beveled frame.
- Deep navy textured central surface.
- Restrained burgundy accents.
- Optional small symmetrical diamond ornaments.
- Realistic metallic highlights.
- Clean and readable central area for dynamic text.

Use the supplied button sprite sheet as the exact visual reference.

Do not add crowns or large heraldic decorations to every button.

Generate or derive separate assets for:

- Base surface.
- Transparent outer frame.
- Left ornament.
- Right ornament.
- Inner border.
- Hover lighting.
- Selected lighting.
- Pressed-state overlay.

Recommended master canvas: 1536 × 384 pixels, or the closest supported aspect ratio.

Keep identical anchor positions, frame silhouettes and dimensions across every state.

The hover state should enhance the existing button rather than transform its shape.

### 10. Secondary button specification

Secondary buttons must be visually lighter than primary buttons.

Use:

- Thinner metallic frames.
- Dark navy surfaces.
- Minimal corner decoration.
- No large crowns.
- No excessive gold illumination.
- Compact proportions.

Use these for settings, credits, back navigation and supporting actions.

Prepare horizontal, compact and square variants.

### 11. Complete game UI asset inventory

Prepare a reusable graphical library covering the following components.

**Navigation**

- Primary menu button.
- Secondary menu button.
- Compact button.
- Icon-only button.
- Back button.
- Close button.
- Confirm button.
- Cancel button.
- Navigation tab.
- Active navigation tab.
- Dropdown selector.
- Menu selection indicator.

**Panels**

- Modal window frame.
- Standard panel frame.
- Large content window.
- Campaign selection frame.
- Saved-game card.
- Multiplayer lobby card.
- Player profile frame.
- Tooltip frame.
- Notification panel.
- Settings panel.
- Section header plaque.

**Form controls**

- Checkbox.
- Checked checkbox.
- Radio button.
- Selected radio button.
- Toggle switch.
- Slider track.
- Slider thumb.
- Text input frame.
- Dropdown arrow.
- Scrollbar track.
- Scrollbar thumb.
- Numeric stepper controls.

**Progress and status**

- Loading bar.
- Loading bar fill.
- Progress bar frame.
- Progress bar fill.
- Locked indicator.
- Online status indicator.
- Offline status indicator.
- Notification indicator.
- Selection highlight.

**Decorative assets**

- Imperial petunia seal.
- Gold diamond ornament.
- Thin horizontal divider.
- Ornamental horizontal divider.
- Corner decorations.
- Burgundy banner.
- Small heraldic medallion.
- Engraved map texture.
- Dark navy seamless material texture.
- Burgundy seamless material texture.
- Gold material strip.

Maintain a consistent artistic language throughout the entire inventory.

### 12. Game iconography

Create a custom icon family matching the Petunya Dominion visual identity.

Required icons include:

- Continue.
- New campaign.
- Load game.
- Multiplayer.
- Settings.
- Profile.
- Language.
- Music.
- Sound.
- Credits.
- Exit.
- Save.
- Delete.
- Confirm.
- Cancel.
- Lock.
- Information.
- Warning.
- Achievement.
- Leaderboard.
- Crown.
- Diplomacy.
- Trade.
- Economy.
- Population.
- Military.
- Construction.
- Research.
- Navigation.

Icons should resemble engraved antique-gold symbols with simplified, recognizable silhouettes.

Do not mix unrelated icon libraries or inconsistent artistic styles.

For small interface sizes, use simplified versions that remain readable at 16–24 pixels.

### 13. Asset preparation and quality assurance

All generated artwork must be processed before use.

Required processing:

- Remove backgrounds accurately.
- Remove unwanted colored pixels around silhouettes.
- Remove red, yellow or white background fringes.
- Preserve fine metallic edges.
- Preserve intended translucent shadows where appropriate.
- Correct inconsistent canvas dimensions.
- Align corresponding button states.
- Normalize padding.
- Verify asset symmetry where applicable.
- Remove unnecessary glow beyond component bounds.
- Optimize image size without visible degradation.

Inspect transparency against white, black, navy and burgundy backgrounds.

Do not blindly remove every white pixel because legitimate ivory highlights may be part of the artwork.

Use lossless PNG or lossless WebP for assets requiring transparency.

Retain original high-resolution master files separately from optimized runtime assets.

### 14. Nine-slice graphical scaling

Implement nine-slice or equivalent border-image scaling for resizable buttons and panels.

Separate graphical components into:

- Top-left corner.
- Top edge.
- Top-right corner.
- Left edge.
- Center surface.
- Right edge.
- Bottom-left corner.
- Bottom edge.
- Bottom-right corner.

Corners must preserve their original dimensions and proportions.

Only the appropriate edge and center sections should stretch or repeat.

For web-based components, consider CSS border-image, CSS masks or independent positioned elements.

Do not stretch complete ornamental images horizontally or vertically.

Ensure that long translations and larger accessibility text sizes do not deform the decorative elements.

### 15. Main menu composition

Create a fullscreen cinematic main menu.

Target composition for 1920 × 1080:

- Fullscreen historical harbor environment.
- Dark gradient on the left to maintain readability.
- Petunya Dominion wordmark in the upper-left region.
- Vertically aligned navigation beneath the wordmark.
- Atmospheric environment visible across the center and right.
- Compact player profile in the upper-right where applicable.
- Language selector.
- Small build/version information at the bottom.
- Audio controls where appropriate.
- Restrained decorative separators.

Menu structure, subject to existing supported functionality:

1. Continue
2. New Campaign
3. Load Game
4. Multiplayer
5. Leaderboards
6. Settings
7. Credits
8. Exit / Return, where meaningful

Continue must appear disabled when no valid saved game exists.

The Multiplayer section should receive appropriate prominence because competition and player progression are core elements of the strategy-game experience.

Group primary gameplay actions separately from secondary utility actions.

Do not add decorative borders around the entire viewport.

### 16. Cinematic background

Use the supplied harbor concept as the artistic reference.

The environment should communicate a prosperous historical maritime empire.

Include, where appropriate:

- Dense historical architecture.
- Harbors and trading ships.
- Industrial buildings.
- Sailing vessels.
- Mountain landscapes.
- Flags.
- Waterfront activity.
- Ocean reflections.
- Atmospheric clouds.
- Warm sunlight.
- Subtle distant smoke.

Do not bake interface elements into the background.

Generate a completely clean environmental background if necessary.

Preferred source resolution: 4K or the highest practical available resolution.

Prepare optimized 1080p and higher-resolution variants.

### 17. Environmental layer separation

Whenever practical, prepare the environment as independently composited layers:

- Background sky.
- Distant mountain silhouettes.
- Distant atmospheric fog.
- Historical city.
- Harbor architecture.
- Ocean.
- Ships.
- Foreground foliage.
- Smoke overlays.
- Moving cloud overlays.
- Lighting overlays.
- Interface readability gradient.

Use layered parallax to create depth.

Where genuine environmental separation is unavailable, use a carefully prepared cinematic video loop instead.

Do not simulate complicated 3D camera movement using a single flat image if it creates obvious distortions.

### 18. Animation system

Animations should be subtle, responsive and grounded in premium game-interface design.

Recommended animation behavior:

**Button hover**

- 120–180ms transition.
- Gradually illuminate the metallic frame.
- Slightly increase text brightness.
- Reveal a restrained internal golden light.
- Play a subtle interface sound.
- Avoid exaggerated scaling.

**Button pressed**

- 60–100ms transition.
- Slight downward displacement of 1–2 pixels.
- Reduce interior brightness.
- Temporarily intensify the contact shadow.

**Selected button**

- Persistent restrained golden border.
- Slightly illuminated interior.
- Optional diamond selection marker.

**Menu entrance**

- Soft atmospheric fade.
- Logo reveal.
- Staggered navigation appearance.
- 40–70ms delay between menu items.
- No excessive particle effects.

**Panels**

- 180–300ms transition.
- Controlled opacity and position changes.
- Preserve the cinematic background.

**Background**

- Gentle environmental movement.
- Slow cloud motion.
- Ocean motion.
- Subtle smoke.
- Optional limited parallax.

Implement reduced-motion support.

Never allow decorative animations to delay actual gameplay actions.

### 19. Audio design

Create a centralized game UI audio manager.

Support:

- Menu ambient soundtrack.
- Harbor ambience.
- Button hover.
- Button click.
- Selection.
- Modal opening.
- Modal closing.
- Confirmation.
- Error.
- Game start.

Use subtle historical and metallic sound characteristics.

Avoid aggressive arcade sounds.

Handle browser autoplay restrictions correctly.

Separate music, ambience and interface volume settings.

Persist audio preferences across sessions.

Avoid repeatedly playing hover sounds during pointer jitter.

### 20. Typography

Use the approved graphical wordmark for the primary game logo.

Recommended typography direction:

- Display and menu headings: Cinzel or a comparable historical serif.
- Supporting text: Source Serif 4 or Cormorant Garamond.
- Statistics and compact game information: a highly readable sans-serif where necessary.

Use fonts with appropriate licensing.

Do not use decorative fonts for every small interface label.

Prioritize readability, especially for statistics, campaign descriptions and settings.

Support localization and long translated strings.

### 21. Suggested project organization

Adapt this structure to the existing repository.

```text
public/
  assets/
    petunya/
      branding/
        wordmark.webp
        imperial-seal.webp

      ui/
        buttons/
          primary/
            surface.webp
            frame.webp
            ornament-left.webp
            ornament-right.webp
            hover-overlay.webp
            active-overlay.webp
            pressed-overlay.webp

          secondary/
          compact/
          icon-button/

        panels/
        tabs/
        inputs/
        sliders/
        toggles/
        checkboxes/
        tooltips/
        scrollbars/
        progress/
        dividers/
        ornaments/
        icons/
        textures/

      environments/
        main-menu/
          harbor-static.webp
          harbor-loop.webm
          layers/

      audio/
        music/
        ambience/
        ui/

src/
  components/
    game-ui/
      GameButton
      GameIconButton
      GamePanel
      GameModal
      GameTab
      GameTooltip
      GameDropdown
      GameSlider
      GameCheckbox
      GameToggle
      GameProgressBar
      GameDivider
      GameLoadingScreen

  features/
    main-menu/
    campaign/
    multiplayer/
    settings/
    saved-games/

  systems/
    audio/
    assets/
    settings/

  styles/
    game-theme.css
    game-animations.css

  config/
    asset-manifest
```

Store original graphical master files separately from optimized deployment assets.

Do not introduce unnecessary large binary files into the application bundle.

### 22. Reusable component architecture

Create a centralized GameButton component.

Suggested TypeScript interface:

```typescript
type GameButtonVariant =
  | "primary"
  | "secondary"
  | "compact"
  | "icon"
  | "danger";

interface GameButtonProps {
  variant?: GameButtonVariant;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  locked?: boolean;
  fullWidth?: boolean;
  onClick?: () => void;
  className?: string;
}
```

Use actual semantic button elements.

Support keyboard navigation, visible focus, accessibility attributes and proper disabled behavior.

All buttons must share the same graphical rendering architecture and theme.

Do not duplicate component code for every menu action.

Build all other UI components with the same reusable design philosophy.

### 23. Asset manifest

Create a centralized asset registry.

For each graphical asset record:

- Unique identifier.
- File location.
- Source canvas dimensions.
- Runtime dimensions.
- Format.
- Intended usage.
- Anchor position.
- Nine-slice insets, if applicable.
- Transparency requirements.
- Associated states.
- Version.
- Original source or generation reference.

Use this manifest to prevent inconsistent component asset usage and simplify future replacement.

### 24. Performance requirements

The game menu must remain responsive on ordinary laptops and desktop computers.

Implement:

- Optimized graphical assets.
- Preloading for essential menu artwork.
- Lazy loading for secondary panels.
- Responsive background resolution.
- GPU-friendly animations.
- Minimal unnecessary re-rendering.
- Shared textures.
- Efficient audio loading.
- Static background fallback.
- Low graphics mode.
- Reduced-motion mode.

Avoid real-time 3D rendering in the main menu unless the existing game engine can support it efficiently.

Prefer CSS opacity and transform animations over expensive continuously animated filters.

Pause unnecessary animations when the browser tab becomes hidden.

Target smooth 60 FPS menu interactions on reasonably capable hardware.

Measure performance rather than assuming the target has been achieved.

### 25. Responsive and fullscreen behavior

Prioritize desktop gaming resolutions:

- 1280 × 720.
- 1366 × 768.
- 1920 × 1080.
- 2560 × 1440.
- 3840 × 2160.
- Ultrawide displays.

Use proportional layout scaling with sensible minimum and maximum dimensions.

Do not stretch the logo or ornamental assets.

Maintain appropriate negative space.

Ensure navigation remains accessible on smaller screens.

Provide an appropriate compact layout for mobile devices if the game supports mobile gameplay.

Implement fullscreen functionality through supported browser APIs where appropriate.

### 26. Asset development showcase

Create a development-only UI showcase, such as a dedicated route or existing component development environment.

Display every available component and its states.

Include:

- Button variants.
- Hover and pressed states.
- Selection and disabled states.
- Multiple button widths.
- Long translated labels.
- Panels of different sizes.
- Inputs and form controls.
- Tooltips.
- Progress bars.
- Icons.
- Decorative assets.
- Typography samples.
- Color tokens.
- Transparency previews.

This showcase must allow developers to evaluate consistency and catch graphical defects before integrating new components into gameplay.

Exclude development-only functionality from normal production navigation.

### 27. Implementation order

Phase 1 — Audit the existing project and reference images.

Phase 2 — Establish the Petunya Dominion design system and asset registry.

Phase 3 — Extract, clean and optimize existing approved graphical assets.

Phase 4 — Generate missing assets using available authorized image-generation capabilities.

Phase 5 — Implement layered reusable UI components.

Phase 6 — Build the component showcase and validate all states.

Phase 7 — Implement the cinematic main menu.

Phase 8 — Connect existing game functionality.

Phase 9 — Extend the visual system into settings, campaign selection, multiplayer and saved-game interfaces.

Phase 10 — Test visual consistency, accessibility, responsiveness and performance.

### 28. Final acceptance criteria

The implementation is acceptable only when:

- The official Petunya Dominion logo is used.
- The approved artwork is faithfully represented.
- The interface resembles a commercial strategy game.
- Buttons use a reusable layered graphical architecture.
- Text is rendered dynamically.
- Button states share consistent geometry.
- Panels and buttons resize without distortion.
- Transparent assets have clean edges.
- Colors and typography are consistent.
- Navigation functionality remains intact.
- There are no fake working features.
- Animations are subtle and responsive.
- The interface remains readable against cinematic backgrounds.
- Desktop resolutions are supported.
- Performance has been tested.
- Keyboard navigation works.
- Missing assets and remaining limitations are documented.

Do not stop after producing a conceptual redesign.

Deliver an integrated, functional, maintainable and visually polished game interface.

The final result should make Petunya Dominion feel like an independent, recognizable, premium strategy-game franchise.
