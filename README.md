# Portfolio Website

A modern, responsive portfolio website built with HTML, CSS, and JavaScript.

## Features

- 🎨 Modern and stylish design with gradient effects
- 📱 Fully responsive for all devices
- ✨ Smooth animations and transitions
- 🌙 Dark theme with purple accent colors
- 📊 Skills visualization with progress bars
- 💼 Project showcase section
- 📝 Experience timeline
- 📧 Contact form
- 🔗 Social media integration
- Playable Three.js motorcycle game with Rapier suspension and collision simulation

## Motorcycle Physics

The ride uses a first-person cockpit camera at the rider's head — handlebars, mirrors, dash and gloved hands stay in view; the 360° viewer remains available for inspecting the full motorcycle and rider. Rapier 3D is pinned in the import map at `@dimforge/rapier3d-compat@0.17.3` and initializes asynchronously. The physics adapter runs a fixed 60 Hz simulation with raycast suspension while the existing arcade route and score logic remain active. Open the site with `?physicsDebug=1` or press **F3** to show chassis, wheel rays, contact points, suspension lengths, and force vectors.

## How to Use

1. Clone this repository
2. Update the content in `index.html` with your information:
   - Personal details (name, title, bio)
   - Skills and percentages
   - Projects (titles, descriptions, links)
   - Experience/timeline
   - Contact information
   - Social media links

3. Replace placeholder images with your actual project screenshots
4. Customize colors in `styles.css` by changing CSS variables
5. Deploy to GitHub Pages

## Deployment to GitHub Pages

1. Go to your repository settings
2. Navigate to "Pages" section
3. Select the main branch as source
4. Your site will be live at `https://psarz.github.io/`

## Customization

### Colors
Edit CSS variables in `styles.css`:
```css
:root {
    --primary-color: #6366f1;
    --secondary-color: #8b5cf6;
    --dark-bg: #0f172a;
    --card-bg: #1e293b;
}
```

### Sections
- Edit sections in `index.html`
- Add/remove project cards
- Update skill percentages
- Modify timeline items

## License

MIT License - Feel free to use for your own portfolio!
