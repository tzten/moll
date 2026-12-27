
/* =================================
   MOLL — BOUNCING LOGO
   Independent animation
================================= */

const canvas = document.getElementById("moll-bouncing-logo");
const ctx = canvas.getContext("2d");

const logo = new Image();
logo.src = "imatges/logomoll.svg";

let width = 0;
let height = 0;
let logoWidth = 105;
let logoHeight = 105;

let x = 100;
let y = 100;

let speedX = 155;
let speedY = 125;

let lastTime = 0;

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Adaptar mida del logo
    logoWidth = Math.min(150, width * 0.22);

    if (logo.naturalWidth && logo.naturalHeight) {
        const ratio = logo.naturalHeight / logo.naturalWidth;
        logoHeight = logoWidth * ratio;
    }

    // Evitar que el logo surti dels límits
    x = Math.max(0, Math.min(x, width - logoWidth));
    y = Math.max(0, Math.min(y, height - logoHeight));
}

function animate(time) {
    requestAnimationFrame(animate);

    if (!logo.complete || !logo.naturalWidth) return;

    if (!lastTime) lastTime = time;

    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    // Netejar sense pintar cap fons
    ctx.clearRect(0, 0, width, height);

    // Dibuixar logo blanc
    ctx.save();

    ctx.filter = "brightness(0) invert(1)";

    ctx.drawImage(
        logo,
        x,
        y,
        logoWidth,
        logoHeight
    );

    ctx.restore();

    // Moviment
    x += speedX * delta;
    y += speedY * delta;

    // Rebot horitzontal
    if (x + logoWidth >= width) {
        x = width - logoWidth;
        speedX *= -1;
    } else if (x <= 0) {
        x = 0;
        speedX *= -1;
    }

    // Rebot vertical
    if (y + logoHeight >= height) {
        y = height - logoHeight;
        speedY *= -1;
    } else if (y <= 0) {
        y = 0;
        speedY *= -1;
    }
}

// Inicialització
logo.onload = () => {
    resizeCanvas();

    x = (width - logoWidth) / 2;
    y = (height - logoHeight) / 2;

    requestAnimationFrame(animate);
};

window.addEventListener("resize", resizeCanvas);
