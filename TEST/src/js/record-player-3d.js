class RecordPlayer3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.vinyl = null;
        this.toneArm = null;
        this.needle = null;
        this.turntable = null;
        this.isSpinning = false;
        this.animationId = null;
        
        this.init();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a222c);

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(
            45,
            this.container.clientWidth / this.container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 8, 12);
        this.camera.lookAt(0, 0, 0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true 
        });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setClearColor(0x1a222c, 1);
        this.container.appendChild(this.renderer.domElement);

        // Lighting
        this.setupLighting();

        // Create record player components
        this.createTurntable();
        this.createVinyl();
        this.createToneArm();

        // Start animation loop
        this.animate();

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);

        // Main directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        // Accent lights
        const blueLight = new THREE.PointLight(0x4a90e2, 0.5, 20);
        blueLight.position.set(-5, 5, 5);
        this.scene.add(blueLight);

        const warmLight = new THREE.PointLight(0xffa500, 0.3, 15);
        warmLight.position.set(5, 3, -5);
        this.scene.add(warmLight);
    }

    createTurntable() {
        // Base turntable
        const baseGeometry = new THREE.CylinderGeometry(4, 4, 0.3, 32);
        const baseMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x2a2a2a,
            shininess: 100 
        });
        this.turntable = new THREE.Mesh(baseGeometry, baseMaterial);
        this.turntable.position.y = -0.15;
        this.turntable.castShadow = true;
        this.turntable.receiveShadow = true;
        this.scene.add(this.turntable);

        // Platter mat
        const matGeometry = new THREE.CylinderGeometry(3.8, 3.8, 0.05, 32);
        const matMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x1a1a1a,
            roughness: 0.8 
        });
        const platterMat = new THREE.Mesh(matGeometry, matMaterial);
        platterMat.position.y = 0.175;
        this.scene.add(platterMat);

        // Center spindle
        const spindleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 16);
        const spindleMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x4a90e2,
            shininess: 200 
        });
        const spindle = new THREE.Mesh(spindleGeometry, spindleMaterial);
        spindle.position.y = 0.45;
        this.scene.add(spindle);
    }

    createVinyl() {
        // Main vinyl disc with more segments for smoother edges
        const vinylGeometry = new THREE.CylinderGeometry(3.5, 3.5, 0.05, 128);
        
        // Create highly detailed vinyl texture with realistic grooves
        const canvas = document.createElement('canvas');
        canvas.width = 1024; // Higher resolution for detail
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        const centerX = 512;
        const centerY = 512;
        
        // Create gradient for vinyl base with more realistic coloring
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 512);
        gradient.addColorStop(0, '#2a2a2a');
        gradient.addColorStop(0.3, '#1a1a1a');
        gradient.addColorStop(0.7, '#0f0f0f');
        gradient.addColorStop(1, '#050505');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1024, 1024);
        
        // Add highly detailed groove rings with varying opacity and width
        for (let radius = 60; radius < 480; radius += 2.5) {
            // Main groove line
            ctx.strokeStyle = `rgba(5, 5, 5, ${0.8 + Math.random() * 0.2})`;
            ctx.lineWidth = 0.8 + Math.random() * 0.4;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Add micro-variations in groove spacing for realism
            if (Math.random() > 0.7) {
                radius += Math.random() * 1.5;
            }
            
            // Deeper grooves every so often (track separations)
            if (radius % 25 < 2.5) {
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        
        // Add spiral groove pattern for ultra-realism
        ctx.strokeStyle = 'rgba(8, 8, 8, 0.6)';
        ctx.lineWidth = 0.5;
        for (let angle = 0; angle < Math.PI * 40; angle += 0.05) {
            const spiralRadius = 60 + (angle / (Math.PI * 40)) * 420;
            const x = centerX + Math.cos(angle) * spiralRadius;
            const y = centerY + Math.sin(angle) * spiralRadius;
            
            if (angle === 0) {
                ctx.beginPath();
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();
        
        // Add surface imperfections and scratches
        for (let i = 0; i < 30; i++) {
            const scratchRadius = 80 + Math.random() * 350;
            const scratchAngle = Math.random() * Math.PI * 2;
            const scratchLength = 20 + Math.random() * 40;
            
            ctx.strokeStyle = `rgba(40, 40, 40, ${0.3 + Math.random() * 0.4})`;
            ctx.lineWidth = 0.5 + Math.random() * 0.5;
            
            const startX = centerX + Math.cos(scratchAngle) * scratchRadius;
            const startY = centerY + Math.sin(scratchAngle) * scratchRadius;
            const endX = startX + Math.cos(scratchAngle + Math.PI/2) * scratchLength;
            const endY = startY + Math.sin(scratchAngle + Math.PI/2) * scratchLength;
            
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }
        
        // Add multiple highlight zones for realistic light reflection
        const highlights = [
            { x: 400, y: 350, size: 120, intensity: 0.15 },
            { x: 600, y: 600, size: 80, intensity: 0.1 },
            { x: 300, y: 700, size: 60, intensity: 0.08 }
        ];
        
        highlights.forEach(highlight => {
            const highlightGradient = ctx.createRadialGradient(
                highlight.x, highlight.y, 0, 
                highlight.x, highlight.y, highlight.size
            );
            highlightGradient.addColorStop(0, `rgba(255, 255, 255, ${highlight.intensity})`);
            highlightGradient.addColorStop(0.5, `rgba(255, 255, 255, ${highlight.intensity * 0.5})`);
            highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = highlightGradient;
            ctx.beginPath();
            ctx.arc(highlight.x, highlight.y, highlight.size, 0, Math.PI * 2);
            ctx.fill();
        });
        
        const vinylTexture = new THREE.CanvasTexture(canvas);
        vinylTexture.wrapS = THREE.RepeatWrapping;
        vinylTexture.wrapT = THREE.RepeatWrapping;
        
        const vinylMaterial = new THREE.MeshPhongMaterial({ 
            map: vinylTexture,
            color: 0x1a1a1a,
            shininess: 400,
            specular: 0x666666,
            bumpMap: vinylTexture,
            bumpScale: 0.02, // Subtle bump mapping for groove depth
            transparent: false,
            opacity: 1.0
        });
        
        this.vinyl = new THREE.Mesh(vinylGeometry, vinylMaterial);
        this.vinyl.position.y = 0.225;
        this.vinyl.castShadow = true;
        this.vinyl.receiveShadow = true;
        this.scene.add(this.vinyl);
        
        // Add a subtle reflection underneath the vinyl
        const reflectionGeometry = new THREE.CylinderGeometry(3.5, 3.5, 0.01, 128);
        const reflectionMaterial = new THREE.MeshPhongMaterial({
            color: 0x0a0a0a,
            transparent: true,
            opacity: 0.3,
            shininess: 500
        });
        const reflection = new THREE.Mesh(reflectionGeometry, reflectionMaterial);
        reflection.position.y = 0.19;
        this.scene.add(reflection);

        // Center label
        const labelGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.02, 32);
        const labelMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x4a90e2,
            shininess: 100 
        });
        const label = new THREE.Mesh(labelGeometry, labelMaterial);
        label.position.y = 0.26;
        this.scene.add(label);

        // Center hole
        const holeGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16);
        const holeMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x000000,
            transparent: true,
            opacity: 0.9 
        });
        const hole = new THREE.Mesh(holeGeometry, holeMaterial);
        hole.position.y = 0.25;
        this.scene.add(hole);
    }

    createToneArm() {
        // Tone arm group
        this.toneArm = new THREE.Group();
        
        // Base/pivot point
        const baseGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
        const baseMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x333333,
            shininess: 100 
        });
        const base = new THREE.Mesh(baseGeometry, baseMaterial);
        base.position.set(4, 0.1, 2);
        this.scene.add(base);

        // Main arm
        const armGeometry = new THREE.CylinderGeometry(0.05, 0.05, 4, 8);
        const armMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x666666,
            shininess: 150 
        });
        const arm = new THREE.Mesh(armGeometry, armMaterial);
        arm.position.set(0, 0, -2);
        arm.rotation.z = Math.PI / 2;
        this.toneArm.add(arm);

        // Cartridge
        const cartridgeGeometry = new THREE.BoxGeometry(0.3, 0.15, 0.2);
        const cartridgeMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x444444,
            shininess: 100 
        });
        const cartridge = new THREE.Mesh(cartridgeGeometry, cartridgeMaterial);
        cartridge.position.set(0, -0.1, -4);
        this.toneArm.add(cartridge);

        // Needle assembly with more detail
        const needleGroup = new THREE.Group();
        
        // Main needle shaft
        const needleGeometry = new THREE.CylinderGeometry(0.008, 0.003, 0.25, 12);
        const needleMaterial = new THREE.MeshPhongMaterial({ 
            color: 0xc0c0c0,
            shininess: 300,
            specular: 0x888888
        });
        this.needle = new THREE.Mesh(needleGeometry, needleMaterial);
        this.needle.position.set(0, -0.125, 0);
        needleGroup.add(this.needle);
        
        // Needle tip (diamond stylus)
        const tipGeometry = new THREE.ConeGeometry(0.002, 0.008, 8);
        const tipMaterial = new THREE.MeshPhongMaterial({
            color: 0xffffff,
            shininess: 500,
            transparent: true,
            opacity: 0.9
        });
        const needleTip = new THREE.Mesh(tipGeometry, tipMaterial);
        needleTip.position.set(0, -0.254, 0);
        needleGroup.add(needleTip);
        
        // Position the needle group
        needleGroup.position.set(0, -0.12, -4);
        this.toneArm.add(needleGroup);
        
        // Store reference to needle group for animation
        this.needleGroup = needleGroup;

        // Position the entire tone arm
        this.toneArm.position.set(4, 2, 2);
        this.toneArm.rotation.y = -0.3; // Rest position
        this.scene.add(this.toneArm);
    }

    startSpinning() {
        this.isSpinning = true;
        this.isAnimatingArm = true;
        
        // Move tone arm to playing position with needle contact
        const targetRotation = -0.85; // Position over record
        this.animateToneArm(targetRotation, true); // true indicates playing mode
        
        // Reset animation flag after tone arm movement completes
        setTimeout(() => {
            this.isAnimatingArm = false;
        }, 2500);
    }

    stopSpinning() {
        this.isSpinning = false;
        this.isAnimatingArm = true;
        
        // Move tone arm back to rest position with slight delay for realism
        setTimeout(() => {
            const targetRotation = -0.25; // Rest position
            this.animateToneArm(targetRotation, false); // false indicates rest mode
            
            // Reset animation flag after tone arm movement completes
            setTimeout(() => {
                this.isAnimatingArm = false;
            }, 2500);
        }, 300); // Small delay before lifting needle
    }

    animateToneArm(targetRotation, isPlaying = false) {
        const startRotation = this.toneArm.rotation.y;
        const startHeight = this.toneArm.position.y;
        const duration = 2500; // 2.5 seconds for realistic movement
        const startTime = Date.now();

        // Calculate target height based on playing state
        const restHeight = 2.0;
        const playingHeight = 0.32; // Lower to make needle contact record
        const targetHeight = isPlaying ? playingHeight : restHeight;

        const animateToneArmStep = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // More realistic easing with overshoot for mechanical feel
            let easeProgress;
            if (progress < 0.5) {
                // Accelerate slowly at first (mechanical inertia)
                easeProgress = 2 * progress * progress;
            } else {
                // Decelerate with slight overshoot and settle
                const t = (progress - 0.5) * 2;
                easeProgress = 0.5 + 0.5 * (2 * t - t * t);
            }
            
            // Add subtle overshoot and settle for realism
            const overshoot = Math.sin(progress * Math.PI * 4) * 0.02 * (1 - progress);
            
            this.toneArm.rotation.y = startRotation + (targetRotation - startRotation) * easeProgress + overshoot;
            
            // Animate height change for needle contact/lift
            this.toneArm.position.y = startHeight + (targetHeight - startHeight) * easeProgress;
            
            // Add slight arm bend during movement (realistic mechanical behavior)
            if (this.toneArm.children[0]) { // Main arm
                const bendAmount = Math.sin(progress * Math.PI) * 0.05;
                this.toneArm.children[0].rotation.x = bendAmount;
            }
            
            // Animate needle position for realistic contact
            if (this.needleGroup && isPlaying) {
                // Lower needle slightly when playing to show contact
                const needleContact = progress * 0.08; // Small downward adjustment
                this.needleGroup.position.y = -0.12 - needleContact;
                
                // Add subtle needle vibration when in contact
                if (easeProgress > 0.8) {
                    const vibration = Math.sin(Date.now() * 0.03) * 0.001;
                    this.needleGroup.position.y += vibration;
                }
            } else if (this.needleGroup && !isPlaying) {
                // Return needle to normal position when not playing
                const needleLift = (1 - progress) * 0.08;
                this.needleGroup.position.y = -0.12 - needleLift;
            }
            
            if (progress < 1) {
                requestAnimationFrame(animateToneArmStep);
            } else {
                // Ensure final position is exact
                this.toneArm.rotation.y = targetRotation;
                this.toneArm.position.y = targetHeight;
                if (this.toneArm.children[0]) {
                    this.toneArm.children[0].rotation.x = 0;
                }
                if (this.needleGroup) {
                    this.needleGroup.position.y = isPlaying ? -0.2 : -0.12;
                }
            }
        };
        
        animateToneArmStep();
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        const time = Date.now() * 0.001;

        // Rotate vinyl if spinning with realistic acceleration/deceleration
        if (this.vinyl) {
            if (this.isSpinning) {
                // Realistic 33⅓ RPM speed (approximately 0.035 radians per frame at 60fps)
                if (!this.vinylSpeed) this.vinylSpeed = 0;
                
                // Accelerate to target speed
                const targetSpeed = 0.035;
                this.vinylSpeed += (targetSpeed - this.vinylSpeed) * 0.02; // Gradual acceleration
                
                this.vinyl.rotation.y += this.vinylSpeed;
                
                // Add subtle wobble for realism (imperfect record)
                const wobble = Math.sin(this.vinyl.rotation.y * 5) * 0.001;
                this.vinyl.position.y = 0.225 + wobble;
                
            } else {
                // Decelerate smoothly when stopping
                if (this.vinylSpeed > 0) {
                    this.vinylSpeed *= 0.95; // Gradual deceleration with friction
                    this.vinyl.rotation.y += this.vinylSpeed;
                    
                    // Remove wobble as it slows down
                    const wobble = Math.sin(this.vinyl.rotation.y * 5) * 0.001 * (this.vinylSpeed / 0.035);
                    this.vinyl.position.y = 0.225 + wobble;
                    
                    if (this.vinylSpeed < 0.001) {
                        this.vinylSpeed = 0;
                        this.vinyl.position.y = 0.225;
                    }
                }
            }
        }

        // Subtle ambient movements when not actively moving tone arm
        if (this.toneArm && (!this.isAnimatingArm)) {
            if (this.isSpinning) {
                // When playing, maintain contact position with subtle tracking movement
                const trackingMovement = Math.sin(time * 0.5) * 0.005;
                this.toneArm.position.y = 0.32 + trackingMovement;
                
                // Simulate needle following groove with micro-movements
                const grooveTracking = Math.sin(time * 8) * 0.001;
                this.toneArm.position.x = 4 + grooveTracking;
                this.toneArm.position.z = 2 + Math.cos(time * 6) * 0.0008;
                
                // Add needle vibration while in contact with grooves
                if (this.needleGroup) {
                    const needleVibration = Math.sin(time * 25) * 0.0005 + Math.cos(time * 31) * 0.0003;
                    this.needleGroup.position.y = -0.2 + needleVibration;
                    
                    // Subtle needle angle adjustment for groove tracking
                    const angleAdjust = Math.sin(time * 3) * 0.002;
                    this.needleGroup.rotation.z = angleAdjust;
                }
            } else {
                // When not playing, use rest position with breathing motion
                const breathe = Math.sin(time * 0.3) * 0.01;
                this.toneArm.position.y = 2 + breathe;
                
                // Tiny random micro-movements for realism
                const microX = Math.sin(time * 1.7) * 0.003;
                const microZ = Math.cos(time * 1.3) * 0.002;
                this.toneArm.position.x = 4 + microX;
                this.toneArm.position.z = 2 + microZ;
                
                // Reset needle position and angle
                if (this.needleGroup) {
                    this.needleGroup.position.y = -0.12;
                    this.needleGroup.rotation.z += (0 - this.needleGroup.rotation.z) * 0.05;
                }
            }
        }

        // Enhanced lighting effects
        if (this.turntable) {
            // Subtle pulsing based on spinning state
            const intensity = this.isSpinning ? 0.15 : 0.08;
            const pulse = Math.sin(time * (this.isSpinning ? 2 : 0.5)) * 0.03;
            this.turntable.material.emissive.setHSL(0.6, 0.3, intensity + pulse);
        }

        // Add subtle camera shake when record is spinning (motor vibration)
        if (this.isSpinning) {
            const shake = Math.sin(time * 30) * 0.002; // High frequency, low amplitude
            this.camera.position.x = 0 + shake;
            this.camera.position.z = 12 + Math.cos(time * 35) * 0.001;
        } else {
            // Return camera to stable position
            this.camera.position.x += (0 - this.camera.position.x) * 0.05;
            this.camera.position.z += (12 - this.camera.position.z) * 0.05;
        }

        // Dynamic lighting that responds to music state
        if (this.scene.children) {
            const lights = this.scene.children.filter(child => child.type === 'PointLight');
            lights.forEach((light, index) => {
                if (this.isSpinning) {
                    // More dynamic lighting when playing
                    const phase = time * (2 + index * 0.5);
                    light.intensity = 0.3 + Math.sin(phase) * 0.2;
                } else {
                    // Calm lighting when not playing
                    light.intensity += (0.3 - light.intensity) * 0.02;
                }
            });
        }

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        if (!this.container) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        if (this.renderer) {
            this.renderer.dispose();
            this.container.removeChild(this.renderer.domElement);
        }
        
        window.removeEventListener('resize', () => this.onWindowResize());
    }
}

// Initialize the 3D record player when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.recordPlayer3D = new RecordPlayer3D('recordPlayerCanvas');
});