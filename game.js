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
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0)
    });

    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    
    // Add contact material properties
    const wheelMaterial = new CANNON.Material('wheel');
    const groundMaterial = new CANNON.Material('ground');
    
    const wheelGroundContact = new CANNON.ContactMaterial(wheelMaterial, groundMaterial, {
      friction: 0.5,
      restitution: 0.3,
      contactEquationStiffness: 1000
    });
    
    this.world.addContactMaterial(wheelGroundContact);
    this.wheelMaterial = wheelMaterial;
    this.groundMaterial = groundMaterial;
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

    // Update ground physics with material
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({
      mass: 0,
      shape: groundShape,
      material: this.groundMaterial
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);
  }

  createRamps() {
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

      // Physics body with material
      const rampShape = new CANNON.Box(new CANNON.Vec3(2.5, 0.05, 1));
      const rampBody = new CANNON.Body({
        mass: 0,
        shape: rampShape,
        material: this.groundMaterial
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
    // Visual components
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

    // Create trucks visual
    const truckGeometry = new THREE.BoxGeometry(0.3, 0.15, 0.8);
    const truckMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x888888,
      roughness: 0.3,
      metalness: 0.8
    });

    const frontTruck = new THREE.Mesh(truckGeometry, truckMaterial);
    frontTruck.position.set(0.7, -0.125, 0);
    frontTruck.castShadow = true;
    this.skateboard.add(frontTruck);

    const backTruck = new THREE.Mesh(truckGeometry, truckMaterial);
    backTruck.position.set(-0.7, -0.125, 0);
    backTruck.castShadow = true;
    this.skateboard.add(backTruck);

    // Create wheels visual
    const wheelGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 32);
    const wheelMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x222222,
      roughness: 0.3,
      metalness: 0.5
    });

    this.wheels = [];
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
      this.wheels.push(wheel);
    });

    this.skateboard.position.y = 1;
    this.scene.add(this.skateboard);

    // Physics bodies
    // Deck body
    const deckShape = new CANNON.Box(new CANNON.Vec3(1, 0.05, 0.25));
    this.deckBody = new CANNON.Body({
      mass: 3,
      shape: deckShape,
      material: this.groundMaterial
    });
    this.deckBody.position.copy(this.skateboard.position);
    this.deckBody.angularDamping = 0.5;
    this.world.addBody(this.deckBody);

    // Wheel bodies
    this.wheelBodies = [];
    wheelPositions.forEach(position => {
      const wheelShape = new CANNON.Sphere(0.1);
      const wheelBody = new CANNON.Body({
        mass: 0.5,
        material: this.wheelMaterial,
        shape: wheelShape,
        angularDamping: 0.4,
        linearDamping: 0.4
      });
      wheelBody.position.set(
        position[0] + this.skateboard.position.x,
        position[1] + this.skateboard.position.y,
        position[2] + this.skateboard.position.z
      );
      this.world.addBody(wheelBody);
      this.wheelBodies.push(wheelBody);

      // Create constraint between deck and wheel
      const constraint = new CANNON.HingeConstraint(
        this.deckBody,
        wheelBody,
        {
          pivotA: new CANNON.Vec3(position[0], position[1], position[2]),
          pivotB: new CANNON.Vec3(0, 0, 0),
          axisA: new CANNON.Vec3(0, 0, 1),
          axisB: new CANNON.Vec3(0, 0, 1)
        }
      );
      this.world.addConstraint(constraint);
    });
  }

  updatePhysics() {
    this.world.step(1/60);

    // Update deck position
    this.skateboard.position.copy(this.deckBody.position);
    this.skateboard.quaternion.copy(this.deckBody.quaternion);

    // Update wheel positions
    this.wheels.forEach((wheel, i) => {
      wheel.position.copy(this.wheelBodies[i].position);
      wheel.quaternion.copy(this.wheelBodies[i].quaternion);
    });

    // Handle keyboard input
    const force = 100;
    if (this.keys['ArrowUp']) {
      this.deckBody.applyLocalForce(new CANNON.Vec3(-force, 0, 0), new CANNON.Vec3(0, 0, 0));
    }
    if (this.keys['ArrowDown']) {
      this.deckBody.applyLocalForce(new CANNON.Vec3(force, 0, 0), new CANNON.Vec3(0, 0, 0));
    }
    if (this.keys['ArrowLeft']) {
      this.deckBody.applyTorque(new CANNON.Vec3(0, force * 0.1, 0));
    }
    if (this.keys['ArrowRight']) {
      this.deckBody.applyTorque(new CANNON.Vec3(0, -force * 0.1, 0));
    }
    if (this.keys['Space']) {
      this.deckBody.applyImpulse(new CANNON.Vec3(0, force * 0.5, 0), new CANNON.Vec3(0, 0, 0));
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