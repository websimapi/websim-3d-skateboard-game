import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

class SkateGame {
  constructor() {
    this.init();
    this.createScene();
    this.createSkateboard();
    this.animate();
  }

  init() {
    // Set up renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    document.getElementById('game-container').appendChild(this.renderer.domElement);

    // Set up camera
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 5, 10);

    // Set up controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    
    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize(), false);
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue background

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    // Add directional light
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(5, 5, 5);
    dirLight.castShadow = true;
    this.scene.add(dirLight);

    // Add ground
    const groundGeometry = new THREE.PlaneGeometry(50, 50);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x808080,
      roughness: 0.8,
      metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  createSkateboard() {
    this.skateboard = new THREE.Group();

    // Create deck with concave and kicktails
    const deckShape = new THREE.Shape();
    const width = 0.8; // 8 inches
    const length = 2.0; // 31.5 inches
    
    // Create curved shape for concave deck
    deckShape.moveTo(-length/2, -width/2);
    deckShape.lineTo(length/2, -width/2);
    deckShape.lineTo(length/2, width/2);
    deckShape.lineTo(-length/2, width/2);
    deckShape.lineTo(-length/2, -width/2);

    const extrudeSettings = {
      steps: 1,
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.1,
      bevelSegments: 3
    };

    const deckGeometry = new THREE.ExtrudeGeometry(deckShape, extrudeSettings);
    const woodTexture = new THREE.TextureLoader().load('https://threejs.org/examples/textures/hardwood2_diffuse.jpg');
    woodTexture.wrapS = woodTexture.wrapT = THREE.RepeatWrapping;
    woodTexture.repeat.set(2, 1);

    const deckMaterial = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.5,
      metalness: 0.2,
    });

    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.castShadow = true;
    deck.receiveShadow = true;
    deck.rotation.z = Math.PI; // Flip the deck right-side up

    // Add grip tape
    const gripTapeGeometry = new THREE.PlaneGeometry(length, width);
    const gripTapeMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 1.0,
      metalness: 0.0
    });
    const gripTape = new THREE.Mesh(gripTapeGeometry, gripTapeMaterial);
    gripTape.position.y = 0.05;
    gripTape.rotation.x = Math.PI;

    // Create trucks (more detailed)
    const createTruck = (x) => {
      const truckGroup = new THREE.Group();

      // Baseplate
      const baseplateGeometry = new THREE.BoxGeometry(0.3, 0.05, 0.6);
      const metalMaterial = new THREE.MeshStandardMaterial({
        color: 0x888888,
        roughness: 0.3,
        metalness: 0.8
      });
      const baseplate = new THREE.Mesh(baseplateGeometry, metalMaterial);
      truckGroup.add(baseplate);

      // Hanger
      const hangerGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8);
      const hanger = new THREE.Mesh(hangerGeometry, metalMaterial);
      hanger.rotation.x = Math.PI / 2;
      hanger.position.y = -0.1;
      truckGroup.add(hanger);

      // Kingpin
      const kingpinGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8);
      const kingpin = new THREE.Mesh(kingpinGeometry, metalMaterial);
      kingpin.position.y = -0.15;
      truckGroup.add(kingpin);

      // Bushings
      const bushingGeometry = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16);
      const bushingMaterial = new THREE.MeshStandardMaterial({
        color: 0x444444,
        roughness: 0.9,
        metalness: 0.0
      });

      const topBushing = new THREE.Mesh(bushingGeometry, bushingMaterial);
      topBushing.position.y = -0.1;
      truckGroup.add(topBushing);

      const bottomBushing = new THREE.Mesh(bushingGeometry, bushingMaterial);
      bottomBushing.position.y = -0.2;
      truckGroup.add(bottomBushing);

      truckGroup.position.set(x, -0.125, 0);
      return truckGroup;
    };

    // Add trucks
    const frontTruck = createTruck(0.7);
    const backTruck = createTruck(-0.7);
    this.skateboard.add(frontTruck, backTruck);

    // Create wheels with better detail
    const createWheel = (position) => {
      const wheelGroup = new THREE.Group();

      // Main wheel body
      const wheelGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 32, 1, true);
      const wheelMaterial = new THREE.MeshStandardMaterial({
        color: 0x3366cc,
        roughness: 0.5,
        metalness: 0.2
      });
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);

      // Wheel core
      const coreGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.082, 16);
      const coreMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.5
      });
      const core = new THREE.Mesh(coreGeometry, coreMaterial);

      wheelGroup.add(wheel, core);
      wheelGroup.position.set(...position);
      wheelGroup.rotation.x = Math.PI / 2; // Fix wheel orientation
      return wheelGroup;
    };

    // Add wheels with corrected positions
    const wheelPositions = [
      [0.7, -0.2, 0.3],  // Front right
      [0.7, -0.2, -0.3], // Front left
      [-0.7, -0.2, 0.3], // Back right
      [-0.7, -0.2, -0.3] // Back left
    ];

    wheelPositions.forEach(position => {
      const wheel = createWheel(position);
      this.skateboard.add(wheel);
    });

    this.skateboard.add(deck, gripTape);
    this.skateboard.position.y = 0.3;
    
    // Rotate the entire skateboard to face forward
    this.skateboard.rotation.y = Math.PI / 2;
    
    this.scene.add(this.skateboard);

    // Add deck graphics (logo)
    const createLogo = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      
      // Create gradient background
      const gradient = ctx.createLinearGradient(0, 0, 256, 0);
      gradient.addColorStop(0, '#ff6b6b');
      gradient.addColorStop(1, '#4ecdc4');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 128);
      
      // Add text
      ctx.fillStyle = 'white';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SKATE', 128, 64);
      
      return new THREE.CanvasTexture(canvas);
    };

    const logoTexture = createLogo();
    const logoGeometry = new THREE.PlaneGeometry(length * 0.8, width * 0.6);
    const logoMaterial = new THREE.MeshBasicMaterial({
      map: logoTexture,
      transparent: true,
    });
    const logo = new THREE.Mesh(logoGeometry, logoMaterial);
    logo.position.y = -0.051;
    logo.rotation.x = -Math.PI/2;
    this.skateboard.add(logo);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize the game when the window loads
window.addEventListener('load', () => {
  new SkateGame();
});