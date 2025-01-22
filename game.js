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
    this.skateboard = new THREE.Group();

    // Create deck with concave and kicktails
    const deckWidth = 0.203; // 8 inches
    const deckLength = 0.787; // 31 inches
    const deckThickness = 0.025; // about 1 inch

    // Custom deck geometry with concave and kicktails
    const deckGeometry = new THREE.BufferGeometry();
    const vertices = [];
    const indices = [];
    const resolution = 20;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const x = (i / resolution - 0.5) * deckLength;
        const z = (j / resolution - 0.5) * deckWidth;
        
        // Add concave curve
        let y = Math.abs(z) * 0.1;
        
        // Add kicktails
        if (Math.abs(x) > deckLength * 0.35) {
          const kickTailStart = deckLength * 0.35;
          const kickTailCurve = (Math.abs(x) - kickTailStart) / (deckLength * 0.15);
          y += Math.pow(kickTailCurve, 2) * 0.1;
        }
        
        vertices.push(x, y, z);
      }
    }

    // Create indices for triangles
    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const a = i * (resolution + 1) + j;
        const b = a + 1;
        const c = a + (resolution + 1);
        const d = c + 1;

        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    deckGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    deckGeometry.setIndex(indices);
    deckGeometry.computeVertexNormals();

    const deckMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x4d2926,
      roughness: 0.7,
      metalness: 0.1,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2
    });

    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.castShadow = true;
    this.skateboard.add(deck);

    // Add grip tape
    const gripTapeGeometry = deckGeometry.clone();
    const gripTapeMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.9,
      metalness: 0.0
    });
    const gripTape = new THREE.Mesh(gripTapeGeometry, gripTapeMaterial);
    gripTape.position.y = deckThickness;
    this.skateboard.add(gripTape);

    // Create detailed trucks
    this.createTrucks();

    // Create detailed wheels with bearings
    this.createWheels();

    this.skateboard.position.y = 1;
    this.scene.add(this.skateboard);

    // Physics setup
    this.setupPhysics();
  }

  createTrucks() {
    const createTruck = (isFont, offset) => {
      const truckGroup = new THREE.Group();
      
      // Baseplate
      const baseplateGeometry = new THREE.BoxGeometry(0.15, 0.02, 0.16);
      const baseplateMatrix = new THREE.MeshStandardMaterial({
        color: 0x888888,
        metalness: 0.8,
        roughness: 0.2
      });
      const baseplate = new THREE.Mesh(baseplateGeometry, baseplateMatrix);
      truckGroup.add(baseplate);

      // Hanger
      const hangerGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.18);
      const hangerMaterial = new THREE.MeshStandardMaterial({
        color: 0x666666,
        metalness: 0.9,
        roughness: 0.1
      });
      const hanger = new THREE.Mesh(hangerGeometry, hangerMaterial);
      hanger.rotation.x = Math.PI / 2;
      hanger.position.y = -0.06;
      truckGroup.add(hanger);

      // Kingpin
      const kingpinGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.08);
      const kingpin = new THREE.Mesh(kingpinGeometry, hangerMaterial);
      kingpin.position.y = -0.04;
      truckGroup.add(kingpin);

      truckGroup.position.set(isFont ? 0.7 : -0.7, -0.125, 0);
      this.skateboard.add(truckGroup);
    };

    createTruck(true, 0.7);
    createTruck(false, -0.7);
  }

  createWheels() {
    const wheelPositions = [
      [0.7, -0.2, 0.3],  // Front right
      [0.7, -0.2, -0.3], // Front left
      [-0.7, -0.2, 0.3], // Back right
      [-0.7, -0.2, -0.3] // Back left
    ];

    this.wheels = [];
    const wheelGeometry = new THREE.CylinderGeometry(0.025, 0.025, 0.025, 32);
    const wheelMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x333333,
      roughness: 0.4,
      metalness: 0.3,
      clearcoat: 0.8
    });

    wheelPositions.forEach(position => {
      const wheelGroup = new THREE.Group();
      
      // Main wheel
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      
      // Bearing
      const bearingGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.027, 16);
      const bearingMaterial = new THREE.MeshStandardMaterial({
        color: 0xCCCCCC,
        metalness: 0.9,
        roughness: 0.1
      });
      const bearing = new THREE.Mesh(bearingGeometry, bearingMaterial);
      
      wheel.rotation.z = Math.PI / 2;
      wheelGroup.add(wheel);
      wheelGroup.add(bearing);
      wheelGroup.position.set(...position);
      
      this.skateboard.add(wheelGroup);
      this.wheels.push(wheelGroup);
    });
  }

  setupPhysics() {
    // Create deck body with more accurate shape
    const deckShape = new CANNON.Box(new CANNON.Vec3(0.787/2, 0.025/2, 0.203/2));
    this.deckBody = new CANNON.Body({
      mass: 1.5, // Typical skateboard deck weight
      shape: deckShape,
      material: this.groundMaterial
    });
    this.deckBody.position.copy(this.skateboard.position);
    this.world.addBody(this.deckBody);

    // Create wheel bodies with proper physics properties
    this.wheelBodies = [];
    this.wheels.forEach((wheelMesh, index) => {
      const wheelShape = new CANNON.Sphere(0.025);
      const wheelBody = new CANNON.Body({
        mass: 0.25, // Typical wheel weight
        material: this.wheelMaterial,
        shape: wheelShape,
        angularDamping: 0.2,
        linearDamping: 0.2
      });

      const pos = wheelMesh.position;
      wheelBody.position.set(
        pos.x + this.skateboard.position.x,
        pos.y + this.skateboard.position.y,
        pos.z + this.skateboard.position.z
      );

      this.world.addBody(wheelBody);
      this.wheelBodies.push(wheelBody);

      // Create constraint between deck and wheel
      const constraint = new CANNON.HingeConstraint(
        this.deckBody,
        wheelBody,
        {
          pivotA: new CANNON.Vec3(pos.x, pos.y, pos.z),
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