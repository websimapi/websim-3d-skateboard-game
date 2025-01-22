import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

class SkateGame {
  constructor() {
    this.init();
    this.initPhysics();
    this.createScene();
    this.createSkateboard();
    this.createRamps();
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

    // Setup keyboard controls
    this.keys = {};
    window.addEventListener('keydown', (e) => this.keys[e.code] = true);
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
  }

  initPhysics() {
    // Create physics world
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0)
    });

    // Configure physics world
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    // Add lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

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
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // Add ground physics
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({
      mass: 0,
      shape: groundShape
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);
  }

  createRamps() {
    // Create ramp geometries and physics
    const createRamp = (position, rotation) => {
      // Visual representation
      const rampGeometry = new THREE.BoxGeometry(5, 0.1, 2);
      const rampMaterial = new THREE.MeshStandardMaterial({ color: 0x808080 });
      const ramp = new THREE.Mesh(rampGeometry, rampMaterial);
      ramp.position.copy(position);
      ramp.rotation.set(...rotation);
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      this.scene.add(ramp);

      // Physics body
      const rampShape = new CANNON.Box(new CANNON.Vec3(2.5, 0.05, 1));
      const rampBody = new CANNON.Body({
        mass: 0,
        shape: rampShape
      });
      rampBody.position.copy(position);
      const quaternion = new CANNON.Quaternion();
      quaternion.setFromEuler(...rotation);
      rampBody.quaternion.copy(quaternion);
      this.world.addBody(rampBody);
    };

    // Create multiple ramps
    createRamp(new THREE.Vector3(5, 1, 0), [0.3, 0, 0]);
    createRamp(new THREE.Vector3(-5, 1, 0), [-0.3, 0, 0]);
    createRamp(new THREE.Vector3(0, 1, 5), [0, 0, 0.3]);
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
    this.skateboard.position.y = 1;
    this.scene.add(this.skateboard);

    // Add skateboard physics
    const skateShape = new CANNON.Box(new CANNON.Vec3(1, 0.05, 0.25));
    this.skateboardBody = new CANNON.Body({
      mass: 5,
      shape: skateShape
    });
    this.skateboardBody.position.copy(this.skateboard.position);
    this.skateboardBody.angularDamping = 0.5;
    this.world.addBody(this.skateboardBody);
  }

  updatePhysics() {
    // Update physics world
    this.world.step(1/60);

    // Update skateboard position
    this.skateboard.position.copy(this.skateboardBody.position);
    this.skateboard.quaternion.copy(this.skateboardBody.quaternion);

    // Handle keyboard input
    const force = 50;
    if (this.keys['ArrowUp']) {
      this.skateboardBody.applyLocalForce(new CANNON.Vec3(-force, 0, 0), new CANNON.Vec3(0, 0, 0));
    }
    if (this.keys['ArrowDown']) {
      this.skateboardBody.applyLocalForce(new CANNON.Vec3(force, 0, 0), new CANNON.Vec3(0, 0, 0));
    }
    if (this.keys['ArrowLeft']) {
      this.skateboardBody.applyTorque(new CANNON.Vec3(0, force * 0.1, 0));
    }
    if (this.keys['ArrowRight']) {
      this.skateboardBody.applyTorque(new CANNON.Vec3(0, -force * 0.1, 0));
    }
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.updatePhysics();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize the game when the window loads
window.addEventListener('load', () => {
  new SkateGame();
});