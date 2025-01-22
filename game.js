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
    // Create skateboard group
    this.skateboard = new THREE.Group();

    // Create deck
    const deckGeometry = new THREE.BoxGeometry(2, 0.1, 0.5);
    const deckMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4d2926,
      roughness: 0.5,
      metalness: 0.2
    });
    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.castShadow = true;
    this.skateboard.add(deck);

    // Create trucks (2 of them)
    const truckGeometry = new THREE.BoxGeometry(0.3, 0.15, 0.8);
    const truckMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x888888,
      roughness: 0.3,
      metalness: 0.8
    });

    // Front truck
    const frontTruck = new THREE.Mesh(truckGeometry, truckMaterial);
    frontTruck.position.set(0.7, -0.125, 0);
    frontTruck.castShadow = true;
    this.skateboard.add(frontTruck);

    // Back truck
    const backTruck = new THREE.Mesh(truckGeometry, truckMaterial);
    backTruck.position.set(-0.7, -0.125, 0);
    backTruck.castShadow = true;
    this.skateboard.add(backTruck);

    // Create wheels (4 of them)
    const wheelGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 32);
    const wheelMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x222222,
      roughness: 0.3,
      metalness: 0.5
    });

    // Position for wheels
    const wheelPositions = [
      [0.7, -0.2, 0.3],  // Front right
      [0.7, -0.2, -0.3], // Front left
      [-0.7, -0.2, 0.3], // Back right
      [-0.7, -0.2, -0.3] // Back left
    ];

    wheelPositions.forEach(position => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.position.set(...position);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      this.skateboard.add(wheel);
    });

    // Add skateboard to scene
    this.skateboard.position.y = 0.3;
    this.scene.add(this.skateboard);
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