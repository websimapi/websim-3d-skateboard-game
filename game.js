import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

class PhysicsGame {
  constructor() {
    // Wait for window load and Ammo initialization
    if (document.readyState === 'complete') {
      this.initializeAmmo();
    } else {
      window.addEventListener('load', () => this.initializeAmmo());
    }
  }

  initializeAmmo() {
    // Make sure Ammo is available
    if (typeof Ammo === 'undefined') {
      setTimeout(() => this.initializeAmmo(), 100);
      return;
    }

    // Initialize Ammo.js
    Ammo().then(() => {
      this.init();
      this.initPhysics();
      this.createScene();
      this.createSkateboard();
      this.animate();
    });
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

    // Store rigid bodies
    this.rigidBodies = [];
    this.tmpTrans = new Ammo.btTransform();
  }

  initPhysics() {
    // Physics configuration
    const collisionConfiguration = new Ammo.btDefaultCollisionConfiguration();
    const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration);
    const broadphase = new Ammo.btDbvtBroadphase();
    const solver = new Ammo.btSequentialImpulseConstraintSolver();
    
    this.physicsWorld = new Ammo.btDiscreteDynamicsWorld(
      dispatcher,
      broadphase,
      solver,
      collisionConfiguration
    );
    
    this.physicsWorld.setGravity(new Ammo.btVector3(0, -9.81, 0));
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

    // Create physics ground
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

    // Create physics for ground
    const groundShape = new Ammo.btStaticPlaneShape(new Ammo.btVector3(0, 1, 0), 0);
    const groundTransform = new Ammo.btTransform();
    groundTransform.setIdentity();
    groundTransform.setOrigin(new Ammo.btVector3(0, 0, 0));
    const groundMass = 0; // 0 mass makes it static
    const groundLocalInertia = new Ammo.btVector3(0, 0, 0);
    const groundMotionState = new Ammo.btDefaultMotionState(groundTransform);
    const groundRbInfo = new Ammo.btRigidBodyConstructionInfo(
      groundMass,
      groundMotionState,
      groundShape,
      groundLocalInertia
    );
    const groundBody = new Ammo.btRigidBody(groundRbInfo);
    this.physicsWorld.addRigidBody(groundBody);
  }

  createSkateboard() {
    // Create skateboard group
    this.skateboard = new THREE.Group();

    // Create deck with physics
    const deckGeometry = new THREE.BoxGeometry(2, 0.1, 0.5);
    const deckMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4d2926,
      roughness: 0.5,
      metalness: 0.2
    });
    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.castShadow = true;
    this.skateboard.add(deck);

    // Physics for deck
    const deckShape = new Ammo.btBoxShape(new Ammo.btVector3(1, 0.05, 0.25));
    const deckTransform = new Ammo.btTransform();
    deckTransform.setIdentity();
    deckTransform.setOrigin(new Ammo.btVector3(0, 0.3, 0));
    const deckMass = 2;
    const deckLocalInertia = new Ammo.btVector3(0, 0, 0);
    deckShape.calculateLocalInertia(deckMass, deckLocalInertia);
    const deckMotionState = new Ammo.btDefaultMotionState(deckTransform);
    const deckRbInfo = new Ammo.btRigidBodyConstructionInfo(
      deckMass,
      deckMotionState,
      deckShape,
      deckLocalInertia
    );
    const deckBody = new Ammo.btRigidBody(deckRbInfo);
    this.physicsWorld.addRigidBody(deckBody);
    this.rigidBodies.push({ mesh: deck, body: deckBody });

    // Add wheels with physics
    const wheelGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 32);
    const wheelMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x222222,
      roughness: 0.3,
      metalness: 0.5
    });

    const wheelPositions = [
      [0.7, -0.2, 0.3],
      [0.7, -0.2, -0.3],
      [-0.7, -0.2, 0.3],
      [-0.7, -0.2, -0.3]
    ];

    wheelPositions.forEach(position => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.position.set(...position);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      this.skateboard.add(wheel);

      // Physics for wheel
      const wheelShape = new Ammo.btCylinderShape(new Ammo.btVector3(0.1, 0.05, 0.1));
      const wheelTransform = new Ammo.btTransform();
      wheelTransform.setIdentity();
      wheelTransform.setOrigin(new Ammo.btVector3(...position));
      const wheelMass = 0.5;
      const wheelLocalInertia = new Ammo.btVector3(0, 0, 0);
      wheelShape.calculateLocalInertia(wheelMass, wheelLocalInertia);
      const wheelMotionState = new Ammo.btDefaultMotionState(wheelTransform);
      const wheelRbInfo = new Ammo.btRigidBodyConstructionInfo(
        wheelMass,
        wheelMotionState,
        wheelShape,
        wheelLocalInertia
      );
      const wheelBody = new Ammo.btRigidBody(wheelRbInfo);
      this.physicsWorld.addRigidBody(wheelBody);
      this.rigidBodies.push({ mesh: wheel, body: wheelBody });

      // Create constraint between deck and wheel
      const pivotA = new Ammo.btVector3(position[0], -0.2, position[2]);
      const pivotB = new Ammo.btVector3(0, 0, 0);
      const constraint = new Ammo.btHingeConstraint(
        deckBody,
        wheelBody,
        pivotA,
        pivotB,
        new Ammo.btVector3(0, 0, 1),
        new Ammo.btVector3(1, 0, 0),
        true
      );
      this.physicsWorld.addConstraint(constraint);
    });

    this.scene.add(this.skateboard);
  }

  updatePhysics() {
    this.physicsWorld.stepSimulation(1 / 60, 10);

    // Update rigid bodies
    for (let i = 0; i < this.rigidBodies.length; i++) {
      const objThree = this.rigidBodies[i].mesh;
      const objAmmo = this.rigidBodies[i].body;
      const ms = objAmmo.getMotionState();
      if (ms) {
        ms.getWorldTransform(this.tmpTrans);
        const p = this.tmpTrans.getOrigin();
        const q = this.tmpTrans.getRotation();
        objThree.position.set(p.x(), p.y(), p.z());
        objThree.quaternion.set(q.x(), q.y(), q.z(), q.w());
      }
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

// Create instance
new PhysicsGame();