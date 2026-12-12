import { useRef, useMemo, useLayoutEffect, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Points, useTexture, Billboard, Text, Html } from '@react-three/drei';
import gsap from 'gsap';

import gas1 from './assets/gas1.png';
import gas2 from './assets/gas2.png';

const StarShader = {
  uniforms: { uTime: { value: 0 }, uSize: { value: 0.1 } },
  vertexShader: `
    attribute float aOffset; attribute vec3 color;
    varying vec3 vColor; varying float vGlimmer;
    uniform float uTime; uniform float uSize;
    void main() {
      vColor = color;
      vGlimmer = 0.5 + 0.5 * sin(uTime * 3.0 + aOffset);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = uSize * (400.0 / -mvPosition.z) * vGlimmer;
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor; varying float vGlimmer;
    void main() {
      float dist = length(gl_PointCoord - vec2(0.5));
      if (dist > 0.5) discard;
      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      gl_FragColor = vec4(vColor, alpha * (0.7 + 0.3 * vGlimmer));
    }
  `
};

const GalaxyShader = {
  uniforms: { uTime: { value: 0 }, uSize: { value: 2.0 } },
  vertexShader: `
    attribute float aOffset; attribute vec3 color;
    varying vec3 vColor; varying float vGlimmer;
    uniform float uTime; uniform float uSize;
    void main() {
      vColor = color;
      float wave = sin(uTime * 1.5 + aOffset);
      vGlimmer = wave > 0.98 ? 1.0 : (0.8 + 0.1 * wave); 
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      float distToCamera = length(mvPosition.xyz);
      gl_PointSize = uSize * clamp(distToCamera * 0.01, 0.15, 1.8);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor; varying float vGlimmer;
    void main() {
      float dist = length(gl_PointCoord - vec2(0.5));
      if (dist > 0.5) discard;
      float alpha = 1.0 - smoothstep(0.1, 0.5, dist);
      gl_FragColor = vec4(vColor, alpha * vGlimmer); 
    }
  `
};

const TexturedNebulaShader = {
  uniforms: { uTex: { value: null }, uColor: { value: new THREE.Color() }, uOpacity: { value: 1.0 }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D uTex; uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec4 t = texture2D(uTex, vUv);
      float pulse = 0.8 + 0.2 * sin(uTime * 0.2 + vUv.x * 3.0);
      gl_FragColor = vec4(t.rgb * uColor, t.a * uOpacity * pulse);
    }
  `
};

function TexturedNebula({ position, size, color, opacity, texture, rotationZ }) {
  const mat = useRef();
  useFrame((state) => {
    if (mat.current) mat.current.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return (
    <Billboard position={position}>
      <mesh rotation={[0, 0, rotationZ]}>
        <planeGeometry args={[size, size]} />
        <shaderMaterial
          ref={mat} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          uniforms={{ uTex: { value: texture }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } }}
          vertexShader={TexturedNebulaShader.vertexShader} fragmentShader={TexturedNebulaShader.fragmentShader}
        />
      </mesh>
    </Billboard>
  );
}

function FadingText({ text, position = [0, 0, 0], zTarget, fadeDist = 35, ...props }) {
  const textRef = useRef();
  useFrame(({ camera }) => {
    if (textRef.current) {
      const dist = Math.abs(camera.position.z - zTarget);
      const opacity = Math.max(0, 1 - dist / fadeDist);
      textRef.current.fillOpacity = opacity;
    }
  });
  return <Text ref={textRef} position={position} {...props}>{text}</Text>;
}

function MenuButton({ text, index, zPosition, onHover, onClick }) {
  const [hovered, setHovered] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const ref = useRef();
  const { camera } = useThree();

  useFrame(() => {
    if (ref.current) {
      const targetX = hovered ? -19 : -20;
      ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, 0.1);
      const distance = Math.abs(camera.position.z - zPosition);
      const shouldEnable = distance < 35;
      if (shouldEnable !== enabled) setEnabled(shouldEnable);
    }
  });

  const handlePointerOver = () => {
    if (!enabled) return;
    setHovered(true);
    onHover(text);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    if (!enabled) return;
    setHovered(false);
    onHover(null);
    document.body.style.cursor = 'auto';
  };

  return (
    <group ref={ref} position={[-20, 3 - index * 3.5, zPosition]} rotation={[0, 0.3, 0]}>
      <FadingText
        text={text}
        zTarget={zPosition}
        fontSize={2}
        color={hovered ? "#00ffcc" : "#ffffff"}
        anchorX="left"
        visible={enabled}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={onClick}
      />
    </group>
  );
}

export default function Universe({ isExploding, scrollProgress, onNavigate, siteContent, projects, onProjectClick, onOpenContactForm }) {
  const { mouse, camera } = useThree();
  const [tex1, tex2] = useTexture([gas1, gas2]);
  
  const pointsRef = useRef();
  const starMat = useRef();
  const galaxyMat = useRef();
  const galaxySpinRef = useRef();
  const prevVideoRef = useRef();
  const focusVideoRef = useRef();
  const nextVideoRef = useRef();
  const bodyOverflowRef = useRef(document.body.style.overflow);

  const [hoveredMenuDesc, setHoveredMenuDesc] = useState("");
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0);
  const [isProjectHovered, setIsProjectHovered] = useState(false);
  const projectHtmlRef = useRef();

  useEffect(() => {
    // Preload all project videos
    projects.forEach(project => {
      const video = document.createElement('video');
      video.src = `/src/assets/projects/${project.video_file}`;
      video.preload = 'auto';
      video.muted = true;
      video.load();
    });
  }, [projects]);

  useEffect(() => {
    if (projects.length > 0) {
      if (focusVideoRef.current) {
        focusVideoRef.current.src = `/src/assets/projects/${projects[selectedProjectIndex].video_file}`;
        focusVideoRef.current.load();
        focusVideoRef.current.currentTime = 0;
        focusVideoRef.current.play().catch(() => {});
      }
    }
  }, [selectedProjectIndex, projects]);

  useEffect(() => {
    if (projects.length > 0) {
      const nextIndex = (selectedProjectIndex + 1) % projects.length;
      if (nextVideoRef.current) {
        nextVideoRef.current.src = `/src/assets/projects/${projects[nextIndex].video_file}`;
        nextVideoRef.current.load();
        nextVideoRef.current.currentTime = 0;
        nextVideoRef.current.play().catch(() => {});
      }
    }
  }, [selectedProjectIndex, projects]);

  const pausePreviewVideos = () => {
    [prevVideoRef, focusVideoRef, nextVideoRef].forEach((videoRef) => {
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.pause();
      }
    });
  };

  const setProjectHoverState = (isHover) => {
    document.body.style.overflow = isHover ? 'hidden' : bodyOverflowRef.current;
  };

  useLayoutEffect(() => {
    return () => {
      document.body.style.overflow = bodyOverflowRef.current;
    };
  }, []);

  const handleProjectWheel = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const goPrevProject = () => {
    if (projects.length === 0) return;
    setSelectedProjectIndex((current) => (current - 1 + projects.length) % projects.length);
    onNavigate(0.70, 0.35);
  };

  const goNextProject = () => {
    if (projects.length === 0) return;
    setSelectedProjectIndex((current) => (current + 1) % projects.length);
    onNavigate(0.70, 0.35);
  };

  // Correctly mapping the descriptions from the DB into the 3D text array
  const menuItems = [
    { label: siteContent.navAbout, desc: siteContent.descAbout, target: 0.32 },
    { label: siteContent.navProjects, desc: siteContent.descProjects, target: 0.70 },
    { label: siteContent.navUpdates, desc: siteContent.descUpdates, target: 1.0 },
    { label: siteContent.navContact, desc: siteContent.descContact, target: 0.60 }
  ];

  const [bgPositions, bgDestinations, bgColors, bgOffsets] = useMemo(() => {
    const count = 15000;
    const pos = new Float32Array(count * 3);
    const dest = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const off = new Float32Array(count);
    const color = new THREE.Color();
    const palette = ["#ffffff", "#00ffcc", "#9db4ff", "#ff8a8a", "#ffd27d", "#ff00ff"];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
      const r = 5 + Math.random() * 500;
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos((Math.random() * 2) - 1);
      dest[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dest[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      dest[i * 3 + 2] = r * Math.cos(phi);
      color.set(palette[Math.floor(Math.random() * palette.length)]);
      cols[i * 3] = color.r; cols[i * 3 + 1] = color.g; cols[i * 3 + 2] = color.b;
      off[i] = Math.random() * 100;
    }
    return [pos, dest, cols, off];
  }, []);

  const [galPositions, galColors, galOffsets] = useMemo(() => {
    const count = 35000;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const off = new Float32Array(count);
    const color = new THREE.Color();
    const coreColors = ["#fff5eb", "#ffe4c4", "#ffddaa", "#ffffff", "#ffd27d"];
    const armColors = ["#e6f0ff", "#cce0ff", "#99c2ff", "#ffffff", "#ffffff", "#ffccdd"];
    for (let i = 0; i < count; i++) {
      const coreRadius = Math.pow(Math.random(), 2.8) * 110; 
      const branches = 2;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const spiralTwist = coreRadius * 0.15;
      const scatter = (Math.random() - 0.5) * (coreRadius * 0.7 + 5); 
      const angle = branchAngle + spiralTwist;
      const thickness = Math.max(0.05, 1.0 - (coreRadius / 110)); 
      const ry = (Math.random() - 0.5) * 8 * thickness;
      pos[i * 3] = Math.cos(angle) * coreRadius + Math.cos(Math.random() * Math.PI * 2) * scatter;
      pos[i * 3 + 1] = ry;
      pos[i * 3 + 2] = Math.sin(angle) * coreRadius + Math.sin(Math.random() * Math.PI * 2) * scatter;
      const distRatio = coreRadius / 110;
      let chosenColor = distRatio < 0.25 ? coreColors[Math.floor(Math.random() * coreColors.length)] : armColors[Math.floor(Math.random() * armColors.length)];
      color.set(chosenColor);
      cols[i * 3] = color.r; cols[i * 3 + 1] = color.g; cols[i * 3 + 2] = color.b;
      off[i] = Math.random() * 100;
    }
    return [pos, cols, off];
  }, []);

  const nebulas = useMemo(() => {
    const data = [];
    const colors = ["#d1a3ff", "#7a00cc", "#4b0082", "#8b0000", "#ff3333", "#ff9999", "#00ffff", "#00b3b3", "#e6d5c3"];
    for (let i = 0; i < 25; i++) {
      data.push({
        id: i,
        pos: [(Math.random() - 0.5) * 600, (Math.random() - 0.5) * 400, 250 - Math.random() * 800],
        size: 400 + Math.random() * 800,
        color: colors[Math.floor(Math.random() * colors.length)],
        opacity: 0.05 + Math.random() * 0.15,
        rotZ: Math.random() * Math.PI * 2,
        isTex1: Math.random() > 0.5
      });
    }
    return data;
  }, []);

  useLayoutEffect(() => {
    if (isExploding && pointsRef.current) {
      const currentPos = pointsRef.current.geometry.attributes.position.array;
      gsap.to(currentPos, {
        endArray: bgDestinations, duration: 4.5, ease: "expo.out",
        onUpdate: () => (pointsRef.current.geometry.attributes.position.needsUpdate = true)
      });
    }
  }, [isExploding, bgDestinations]);

  useFrame((state) => {
    if (!isProjectHovered) {
      camera.rotation.y = THREE.MathUtils.lerp(camera.rotation.y, -mouse.x * 0.12, 0.05);
      camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, mouse.y * 0.12, 0.05);
    }
    const targetZ = 5 + (scrollProgress * 350);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.08);
    if (starMat.current) starMat.current.uniforms.uTime.value = state.clock.elapsedTime;
    if (galaxyMat.current) galaxyMat.current.uniforms.uTime.value = state.clock.elapsedTime;
    if (galaxySpinRef.current) galaxySpinRef.current.rotation.y -= 0.0003;

    if (projectHtmlRef.current) {
      const dist = Math.abs(camera.position.z - 225);
      const opacity = Math.max(0, 1 - dist / 70);
      projectHtmlRef.current.style.opacity = opacity;
    }
  });

  return (
    <group>
      <Points ref={pointsRef} positions={bgPositions} colors={bgColors} stride={3}>
        <bufferAttribute attach="attributes-aOffset" count={15000} array={bgOffsets} itemSize={1} />
        <shaderMaterial ref={starMat} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          uniforms={StarShader.uniforms} vertexShader={StarShader.vertexShader} fragmentShader={StarShader.fragmentShader} />
      </Points>
      
      <group position={[0, -10, 180]} rotation={[0.6, 0.4, -0.3]}>
        <group ref={galaxySpinRef}>
          <Points positions={galPositions} colors={galColors} stride={3}>
            <bufferAttribute attach="attributes-aOffset" count={35000} array={galOffsets} itemSize={1} />
            <shaderMaterial ref={galaxyMat} transparent depthWrite={false} blending={THREE.AdditiveBlending}
              uniforms={GalaxyShader.uniforms} vertexShader={GalaxyShader.vertexShader} fragmentShader={GalaxyShader.fragmentShader} />
          </Points>
        </group>
      </group>
      
      {nebulas.map((neb) => (
        <TexturedNebula key={neb.id} texture={neb.isTex1 ? tex1 : tex2} position={neb.pos} size={neb.size} color={neb.color} opacity={neb.opacity} rotationZ={neb.rotZ} />
      ))}

      <group position={[0, 0, -20]}>
        <FadingText text="HEARTHFIRE" zTarget={30} position={[0, 2, 0]} fontSize={8} letterSpacing={0.05} textAlign="center" anchorX="center" />
        <FadingText text="S T U D I O S" zTarget={30} position={[0, -2, 0]} fontSize={2.5} letterSpacing={0.68} textAlign="center" anchorX="center" color="#00ffcc" />
      </group>

      <group>
        {menuItems.map((item, i) => (
          <MenuButton 
            key={item.label} text={item.label} index={i} zPosition={46} 
            onHover={(t) => setHoveredMenuDesc(t ? item.desc : "")}
            onClick={() => { if (item.target !== null) onNavigate(item.target); }}
          />
        ))}
        <group position={[20, 0, 46]} rotation={[0, -0.3, 0]}>
          <FadingText text={hoveredMenuDesc} zTarget={46} fontSize={1.2} maxWidth={18} anchorX="right" textAlign="right" color="#9db4ff" />
        </group>
      </group>

      <group position={[-15, 5, 100]} rotation={[0, 0.3, 0]}>
        <FadingText text={siteContent.aboutTitle} zTarget={100} position={[-5, 1, 0]} fontSize={4} anchorX="left" color="#00ffcc" />
        <FadingText text={siteContent.aboutDesc} zTarget={100} position={[-5, -8, 0]} fontSize={1} maxWidth={20} anchorX="left" />
      </group>

      <group position={[15, 5, 130]} rotation={[0, -0.3, 0]}>
        <FadingText text={siteContent.aboutTitle2} zTarget={130} position={[5, 1, 0]} fontSize={4} anchorX="right" color="#00ffcc" />
        <FadingText text={siteContent.aboutDesc2} zTarget={130} position={[5, -8, 0]} fontSize={1} maxWidth={20} anchorX="right" />
      </group>

      <group position={[-15, 5, 160]} rotation={[0, 0.3, 0]}>
        <FadingText text={siteContent.aboutTitle3} zTarget={160} position={[-5, 1, 0]} fontSize={4} anchorX="left" color="#00ffcc" />
        <FadingText text={siteContent.aboutDesc3} zTarget={160} position={[-5, -8, 0]} fontSize={1} maxWidth={20} anchorX="left" />
      </group>

      {/* SECTION 4: Projects (z = 225) */}
      {projects.length > 0 && (() => {
        const projectCount = projects.length;
        const focusIndex = selectedProjectIndex;
        const prevIndex = (focusIndex - 1 + projectCount) % projectCount;
        const nextIndex = (focusIndex + 1) % projectCount;

        const arrowStyle = {
          width: '64px', height: '64px', borderRadius: '999px', border: '1px solid rgba(0,255,204,0.35)',
          background: 'rgba(3, 10, 18, 0.82)', color: '#00ffcc', fontSize: '1.7rem', cursor: 'pointer',
          boxShadow: '0 0 24px rgba(0,255,204,0.18)', transition: 'transform 0.2s ease, background 0.2s ease',
          display: 'grid', placeItems: 'center', outline: 'none'
        };

        return (
          <group position={[-18, 0, 225]} rotation={[0, 0.2, 0]}>
            <Html transform style={{ width: '560px', pointerEvents: 'auto' }}>
              <div ref={projectHtmlRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', width: '100%', pointerEvents: 'auto' }} onWheel={handleProjectWheel} onMouseEnter={() => { setProjectHoverState(true); setIsProjectHovered(true); }} onMouseLeave={() => { setProjectHoverState(false); setIsProjectHovered(false); }}>
                <button style={arrowStyle} onClick={goPrevProject} aria-label="Previous Project">▲</button>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '18px', alignItems: 'center' }}>
                  <video
                    ref={prevVideoRef}
                    className="project-preview project-preview-blur"
                    autoPlay
                    muted
                    loop
                  />
                  <video
                    ref={focusVideoRef}
                    className="project-preview project-preview-focus"
                    autoPlay
                    muted
                    loop
                    onClick={() => {
                      pausePreviewVideos();
                      onProjectClick(projects[focusIndex]);
                    }}
                  />
                  <video
                    ref={nextVideoRef}
                    className="project-preview project-preview-blur"
                    autoPlay
                    muted
                    loop
                  />
                </div>
                <button style={arrowStyle} onClick={goNextProject} aria-label="Next Project">▼</button>
              </div>
            </Html>
          </group>
        );
      })()}

      {/* Right side description */}
      {projects.length > 0 && (() => {
        const projectCount = projects.length;
        const focusIndex = selectedProjectIndex;
        return (
          <group position={[18, 0, 225]} rotation={[0, -0.2, 0]}>
            <FadingText
              text={projects[focusIndex].title}
              zTarget={225}
              fadeDist={70}
              position={[0, 6, 0]}
              fontSize={3}
              anchorX="left"
              color="#00ffcc"
            />
            <FadingText
              text={projects[focusIndex].short_desc}
              zTarget={225}
              fadeDist={70}
              position={[0, -6, 0]}
              fontSize={1.5}
              maxWidth={24}
              anchorX="left"
            />
          </group>
        );
      })()}

      {/* CONTACT SECTION (Z = 200) */}
      <group>
        {['Phone', 'Mail', 'Office'].map((item, i) => {
          const contactDescMap = {
            Phone: siteContent.descContactPhone,
            Mail: siteContent.descContactMail,
            Office: siteContent.descContactLocation
          };
          const contactLabelMap = {
            Phone: siteContent.contactPhone,
            Mail: siteContent.contactMail,
            Office: siteContent.contactLocation
          };
          const handleContactClick = () => {
            if (item === 'Mail') {
              onOpenContactForm();
            } else if (item === 'Office') {
              window.open('https://maps.app.goo.gl/fRDMXL8svFxRRpbW7', '_blank');
            }
          };
          return (
            <MenuButton
              key={item}
              text={contactLabelMap[item]}
              index={i}
              zPosition={200}
              onHover={(t) => setHoveredMenuDesc(t ? contactDescMap[item] : '')}
              onClick={handleContactClick}
            />
          );
        })}
        <group position={[20, 0, 200]} rotation={[0, -0.3, 0]}>
          <FadingText text={hoveredMenuDesc} zTarget={200} fontSize={1.2} maxWidth={18} anchorX="right" textAlign="right" color="#9db4ff" />
        </group>
      </group>

    </group>
  );
}