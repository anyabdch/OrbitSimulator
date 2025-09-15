/* value of slider updated when value of input changes and vice versa */
document.querySelectorAll('.slider-input-pair').forEach(pair => {
  const slider = pair.querySelector('input[type="range"]');
  const numberInput = pair.querySelector('input[type="number"]');

  
  slider.addEventListener('input', () => {
    numberInput.value = slider.value;
  });

  numberInput.addEventListener('input', () => {
    slider.value = numberInput.value;
  });
});

/* Newtonian Gravity Orbital Simulation */
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');

const G = 6.67430e-11; // Gravitational constant (m³/kg·s²)

// Simulation parameters
let centralMass, orbitingMass, semiMajorAxis, initialVelocity, eccentricity, timeStep;

// State variables - maintain between frames
let position = { x: 0, y: 0 };
let velocity = { x: 0, y: 0 };
let simulationScale = 1; // Scale factor for visualization

// Trail points to visualize orbit path
const trailPoints = [];
const maxTrailPoints = 200;

// Function to update simulation parameters from controls
function updateSimulationParams() {
    centralMass = parseFloat(document.getElementById('mass1-input').value) * 1e30;
    orbitingMass = parseFloat(document.getElementById('mass2-input').value) * 1e27;
    semiMajorAxis = parseFloat(document.getElementById('radius-input').value) * 1e11; 
    initialVelocity = parseFloat(document.getElementById('velocity-input').value) * 1000;
    eccentricity = parseFloat(document.getElementById('eccentricity-input').value);
    timeStep = parseFloat(document.getElementById('speed-input').value) * 1e5; 

    // Calculate visualization scale based on semi-major axis
    const maxDisplayRadius = Math.min(canvas.width, canvas.height) * 0.4;
    /* Determine the maximum distance the orbiting body will reach from the central body */
    // For an elliptical orbit, this is the apoapsis distance: a*(1+e) where a is semi-major axis
    
    simulationScale = maxDisplayRadius / ((semiMajorAxis * (1 + eccentricity)) * 2); /* apoapsis twice for full breadth */
   
}

// Initialize orbital position and velocity based on Keplerian elements
function initializeOrbit() {
    updateSimulationParams();

    // Position at periapsis (closest approach)
    const periapsis = semiMajorAxis * (1 - eccentricity);
    position.x = periapsis;
    position.y = 0;

    /* Velocity at periapsis using vis-viva equation and conservation of angular momentum
    const velocityAtPeriapsis = Math.sqrt(G * centralMass * (2 / periapsis - 1 / semiMajorAxis)); */
    velocity.x = 0;
    velocity.y = initialVelocity; 

    // Clear trail
    trailPoints.length = 0;
}

/* Convert simulation coordinates to canvas coordinates */
function toCanvasCoords(pos) {
    return {
        x: canvas.width / 2 + pos.x * simulationScale,
        y: canvas.height / 2 - pos.y * simulationScale
    };
}

// Draw an arrow vector
function drawArrow(ctx, fromX, fromY, toX, toY, color, width = 2) {
    const headLength = 10;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const angle = Math.atan2(dy, dx);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;

    // Draw the line
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    // Draw the arrowhead
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6),
               toY - headLength * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6),
               toY - headLength * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
}

// Draw vector labels
function drawVectorLabel(ctx, x, y, text, color) {
    ctx.fillStyle = color;
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y - 5);
}

// Main vector drawing function
function drawVectors(objectPos, distance, currentVelocity, currentAcceleration) {
    const showVelocity = document.getElementById('show-velocity').checked;
    const showForce = document.getElementById('show-force').checked;
    const showAcceleration = document.getElementById('show-acceleration').checked;

    if (!showVelocity && !showForce && !showAcceleration) return;

    // Dynamic vector scaling factors based on orbit size
    const baseScale = Math.min(canvas.width, canvas.height) / 800;
    const velocityScale = 0.3 * baseScale; // Scale down velocity vector for visibility
    const forceScale = 8e11 * baseScale; // Scale up force vector for visibility
    const accelerationScale = 5e5 * baseScale; // Scale up acceleration vector for visibility

    // Calculate vector components
    const velocityX = velocity.x * simulationScale * velocityScale;
    const velocityY = -velocity.y * simulationScale * velocityScale; // Flip Y for canvas coords

    const forceDirection = { x: -position.x / distance, y: -position.y / distance };
    const forceX = forceDirection.x * forceScale * simulationScale;
    const forceY = -forceDirection.y * forceScale * simulationScale; // Flip Y for canvas coords

    const accelerationX = forceDirection.x * accelerationScale * simulationScale;
    const accelerationY = -forceDirection.y * accelerationScale * simulationScale; // Flip Y for canvas coords

    // Draw velocity vector (green)
    if (showVelocity) {
        drawArrow(ctx, objectPos.x, objectPos.y,
                 objectPos.x + velocityX, objectPos.y + velocityY,
                 '#00ff00', 3);
        drawVectorLabel(ctx, objectPos.x + velocityX, objectPos.y + velocityY,
                       'v', '#00ff00');
    }

    // Draw gravitational force vector (red)
    if (showForce) {
        drawArrow(ctx, objectPos.x, objectPos.y,
                 objectPos.x + forceX, objectPos.y + forceY,
                 '#ff0000', 3);
        drawVectorLabel(ctx, objectPos.x + forceX, objectPos.y + forceY,
                       'F', '#ff0000');
    }

    // Draw acceleration vector (orange)
    if (showAcceleration) {
        drawArrow(ctx, objectPos.x, objectPos.y,
                 objectPos.x + accelerationX, objectPos.y + accelerationY,
                 '#ffa500', 2);
        drawVectorLabel(ctx, objectPos.x + accelerationX, objectPos.y + accelerationY,
                       'a', '#ffa500');
    }
}

function update() {
    // Calculate distance from central object
    const r = Math.sqrt(position.x ** 2 + position.y ** 2);

    // Calculate gravitational acceleration using Newton's law: a = GM/r²
    const acceleration = G * centralMass / (r * r);

    // Direction of acceleration (towards center)
    const ax = -acceleration * (position.x / r);
    const ay = -acceleration * (position.y / r);

    // Update velocity using Newton's second law
    velocity.x += ax * timeStep;
    velocity.y += ay * timeStep;

    // Update position
    position.x += velocity.x * timeStep;
    position.y += velocity.y * timeStep;

    // Add current position to trail
    trailPoints.push({ x: position.x, y: position.y });
    if (trailPoints.length > maxTrailPoints) {
        trailPoints.shift();
    }

    // Update display values
    const currentVelocity = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
    const currentDistance = r;
    const currentAcceleration = acceleration; 
    const currentForce = G * centralMass * orbitingMass / (r * r);

    document.getElementById('velocity-display').textContent = (currentVelocity / 1000).toFixed(2) + ' km/s';
    document.getElementById('distance-display').textContent = (currentDistance / 1e9).toFixed(2) + ' × 10⁶ km';
    document.getElementById('acceleration-display').textContent = currentAcceleration.toExponential(2) + ' m/s²';
    document.getElementById('force-display').textContent = currentForce.toExponential(2) + ' N';

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw orbital trail
    if (trailPoints.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(100, 150, 255, 0.6)';
        ctx.lineWidth = 1;
        const firstPoint = toCanvasCoords(trailPoints[0]);
        ctx.moveTo(firstPoint.x, firstPoint.y);
        for (let i = 1; i < trailPoints.length; i++) {
            const point = toCanvasCoords(trailPoints[i]);
            ctx.lineTo(point.x, point.y);
        }
        ctx.stroke();
        ctx.closePath();
    }

    // Draw central object (proportional to mass)
    const centralObject = toCanvasCoords({ x: 0, y: 0 });
    const centralSize = Math.max(8, Math.min(20, Math.log(centralMass / 1e30) * 3 + 12));
    ctx.beginPath();
    ctx.arc(centralObject.x, centralObject.y, centralSize, 0, 2 * Math.PI);
    ctx.fillStyle = '#ff6b35';
    ctx.fill();
    ctx.strokeStyle = '#d4380d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.closePath();

    // Draw vectors if enabled
    const orbitingObject = toCanvasCoords(position);
    drawVectors(orbitingObject, r, currentVelocity, currentAcceleration);

    // Draw orbiting object (proportional to mass)
    const orbitingSize = Math.max(4, Math.min(12, Math.log(orbitingMass / 1e27) * 2 + 6));
    ctx.beginPath();
    ctx.arc(orbitingObject.x, orbitingObject.y, orbitingSize, 0, 2 * Math.PI);
    ctx.fillStyle = '#1890ff';
    ctx.fill();
    ctx.strokeStyle = '#0050b3';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.closePath();
};

// Initialize orbit and draw initial state
initializeOrbit();
update();

/* Global interval ID to track animation */
let animationIntervalId = null;

/* clicking run simulation should start the animation */
document.getElementById('run-btn').addEventListener('click', () => {
  // Clear any existing interval first to prevent multiple animations
  if (animationIntervalId) {
    clearInterval(animationIntervalId);
  }
  // Initialize orbit with current parameters
  initializeOrbit();
  // Start the animation
  animationIntervalId = setInterval(update, 50); // Using 50ms for stable animation
  document.getElementById('play-pause-btn').textContent = 'Pause';
});

document.getElementById('reset-btn').addEventListener('click', () => {
  // Stop any running animation
  if (animationIntervalId) {
    clearInterval(animationIntervalId);
    animationIntervalId = null;
    document.getElementById('play-pause-btn').textContent = 'Play';
  }

  // Reset the animation to initial state
  initializeOrbit();
  update();
});

document.getElementById('play-pause-btn').addEventListener('click', () => {
  // Toggle play/pause state
  if (animationIntervalId) {
    clearInterval(animationIntervalId);
    animationIntervalId = null;
    document.getElementById('play-pause-btn').textContent = 'Play';
  } else {
    animationIntervalId = setInterval(update, 50); // Using 50ms for stable animation
    document.getElementById('play-pause-btn').textContent = 'Pause';
  }
});

// Update visualization when slider values change
document.querySelectorAll('.slider, .value-input').forEach(input => {
  input.addEventListener('input', () => {
    initializeOrbit();
    update();
  });
});

// Vector panel toggle functionality
document.getElementById('vector-toggle').addEventListener('click', () => {
  const vectorControls = document.querySelector('.vector-controls');
  vectorControls.classList.toggle('minimized');
});