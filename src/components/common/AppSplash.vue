<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { translate } from '@/i18n/index.js'

onMounted(() => document.body.classList.add('oc-splash-active'))
onBeforeUnmount(() => document.body.classList.remove('oc-splash-active'))
</script>

<template>
  <div class="oc-splash" role="status" aria-live="polite">
    <div class="oc-splash-halftone" aria-hidden="true"></div>

    <header class="oc-splash-masthead">
      <div class="oc-splash-brand">
        <img src="/otakuclash-mark.svg" alt="" width="42" height="42" />
        <span>Otaku<span>Clash</span></span>
      </div>
      <span class="oc-splash-edition">OC / ISSUE 001</span>
    </header>

    <main class="oc-splash-main">
      <section class="oc-splash-comic" aria-label="OtakuClash">
        <div class="oc-splash-panel oc-splash-panel-blue" aria-hidden="true"></div>
        <div class="oc-splash-panel oc-splash-panel-violet" aria-hidden="true"></div>
        <div class="oc-splash-panel oc-splash-panel-cyan" aria-hidden="true"></div>
        <div class="oc-splash-panel oc-splash-panel-red" aria-hidden="true"></div>
        <div class="oc-splash-speedlines" aria-hidden="true"></div>

        <p class="oc-splash-kicker">{{ translate('splash.kicker') }}</p>
        <div class="oc-splash-sticker" aria-hidden="true">
          <span>ALL</span>
          <span>FANDOMS</span>
          <span>WELCOME</span>
        </div>

        <div class="oc-splash-impact" aria-hidden="true"></div>
        <h1 class="oc-splash-title">
          <span>OTAKU</span>
          <strong>CLASH<span>!</span></strong>
        </h1>
        <img
          class="oc-splash-emblem"
          src="/otakuclash-mark.svg"
          alt=""
          width="76"
          height="76"
        />

        <p class="oc-splash-word oc-splash-word-anime" aria-hidden="true">ANIME</p>
        <p class="oc-splash-word oc-splash-word-play" aria-hidden="true">PLAY</p>
        <p class="oc-splash-word oc-splash-word-create" aria-hidden="true">CREATE</p>
        <p class="oc-splash-word oc-splash-word-otaku" aria-hidden="true">OTAKU!</p>
        <span class="oc-splash-frame-number" aria-hidden="true">01 / 04</span>
      </section>

      <div class="oc-splash-caption">
        <p>{{ translate('splash.tagline') }}</p>
        <div class="oc-splash-loading" :aria-label="translate('splash.loading')">
          <span></span><span></span><span></span>
        </div>
        <span class="oc-splash-loading-label">{{ translate('splash.loading') }}</span>
      </div>
    </main>

    <footer class="oc-splash-footer">
      <span>{{ translate('splash.footer') }}</span>
    </footer>
  </div>
</template>

<style scoped>
.oc-splash {
  --comic-ink: #061025;
  --comic-paper: #fff8e9;
  --comic-yellow: #ffd443;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: max(24px, env(safe-area-inset-top)) max(28px, env(safe-area-inset-right)) max(22px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left));
  background:
    radial-gradient(ellipse at 50% 43%, #172752 0, #0a1229 53%, #050817 100%);
  color: var(--comic-paper);
  font-family: 'Montserrat', system-ui, sans-serif;
}

.oc-splash-halftone {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.16;
  background-image: radial-gradient(circle, #6c84b8 1px, transparent 1.4px);
  background-size: 13px 13px;
  mask-image: linear-gradient(115deg, #000 0, transparent 38%, transparent 62%, #000 100%);
  pointer-events: none;
}

.oc-splash-masthead,
.oc-splash-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  width: min(100%, 1100px);
  margin: 0 auto;
}

.oc-splash-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  font-size: 16px;
  font-weight: 850;
  letter-spacing: -0.05em;
}

.oc-splash-brand > span > span {
  color: #00e5ff;
}

.oc-splash-brand img {
  flex: none;
  width: 42px;
  height: 42px;
  filter: drop-shadow(0 4px 12px rgba(0, 229, 255, 0.24));
}

.oc-splash-edition,
.oc-splash-footer {
  color: rgba(223, 230, 249, 0.57);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.2em;
}

.oc-splash-edition {
  white-space: nowrap;
}

.oc-splash-main {
  display: grid;
  flex: 1;
  min-height: 0;
  align-content: center;
  justify-items: center;
  gap: 20px;
  padding: 18px 0;
}

.oc-splash-comic {
  position: relative;
  isolation: isolate;
  width: min(100%, 850px);
  height: min(56vh, 450px);
  min-height: 310px;
  overflow: hidden;
  border: 3px solid var(--comic-paper);
  background: var(--comic-ink);
  box-shadow: 12px 12px 0 rgba(0, 0, 0, 0.36);
  transform: rotate(-1.1deg);
  animation: oc-splash-page-in 650ms cubic-bezier(0.16, 0.82, 0.22, 1) both;
}

.oc-splash-panel {
  position: absolute;
  z-index: -2;
  overflow: hidden;
}

.oc-splash-panel::after {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(4, 13, 34, 0.52) 1px, transparent 1.5px);
  background-size: 9px 9px;
  content: "";
  opacity: 0.48;
}

.oc-splash-panel-blue {
  top: 0;
  left: 0;
  width: 45%;
  height: 58%;
  background: #1766e8;
  clip-path: polygon(0 0, 100% 0, 86% 100%, 0 88%);
}

.oc-splash-panel-violet {
  top: 0;
  right: 0;
  width: 60%;
  height: 60%;
  background: #5935c9;
  clip-path: polygon(11% 0, 100% 0, 100% 83%, 0 100%);
}

.oc-splash-panel-cyan {
  bottom: 0;
  left: 0;
  width: 57%;
  height: 51%;
  background: #00b7c9;
  clip-path: polygon(0 0, 100% 15%, 88% 100%, 0 100%);
}

.oc-splash-panel-red {
  right: 0;
  bottom: 0;
  width: 56%;
  height: 48%;
  background: #f13b59;
  clip-path: polygon(0 0, 100% 20%, 100% 100%, 12% 100%);
}

.oc-splash-speedlines {
  position: absolute;
  z-index: -1;
  inset: -20%;
  background: repeating-conic-gradient(
    from 258deg at 50% 53%,
    transparent 0deg 3.5deg,
    rgba(255, 248, 233, 0.12) 3.8deg 4.1deg,
    transparent 4.4deg 8deg
  );
  mask-image: radial-gradient(ellipse at center, transparent 0 23%, #000 58%);
  opacity: 0.65;
  animation: oc-splash-lines-in 900ms ease-out both;
}

.oc-splash-kicker {
  position: absolute;
  top: 8%;
  left: 5%;
  max-width: 47%;
  margin: 0;
  color: var(--comic-paper);
  font-size: clamp(9px, 1.4vw, 12px);
  font-weight: 900;
  letter-spacing: 0.16em;
  line-height: 1.5;
  text-transform: uppercase;
  text-shadow: 2px 2px 0 var(--comic-ink);
  transform: rotate(-3deg);
}

.oc-splash-sticker {
  position: absolute;
  top: 8%;
  right: 6%;
  display: grid;
  width: 92px;
  height: 92px;
  align-content: center;
  border: 2px solid var(--comic-ink);
  border-radius: 50%;
  background: var(--comic-yellow);
  color: var(--comic-ink);
  font-size: 9px;
  font-weight: 950;
  line-height: 1.3;
  text-align: center;
  transform: rotate(11deg);
  box-shadow: 3px 4px 0 var(--comic-ink);
  animation: oc-splash-sticker-in 520ms 260ms cubic-bezier(0.16, 0.82, 0.22, 1) both;
}

.oc-splash-impact {
  position: absolute;
  top: 49%;
  left: 50%;
  z-index: -1;
  width: clamp(220px, 37vw, 340px);
  aspect-ratio: 1;
  background: var(--comic-yellow);
  clip-path: polygon(
    50% 0%, 57% 16%, 70% 5%, 72% 23%, 90% 17%, 84% 34%,
    100% 43%, 83% 51%, 98% 64%, 79% 67%, 86% 86%, 67% 79%,
    60% 98%, 49% 82%, 36% 100%, 33% 80%, 14% 88%, 21% 68%,
    2% 61%, 18% 49%, 0% 37%, 21% 33%, 13% 14%, 34% 21%,
    39% 2%
  );
  filter: drop-shadow(7px 8px 0 var(--comic-ink));
  transform: translate(-50%, -50%) rotate(-8deg) scale(0.7);
  animation: oc-splash-impact-in 640ms 110ms cubic-bezier(0.12, 0.85, 0.22, 1.15) forwards;
}

.oc-splash-title {
  position: absolute;
  top: 51%;
  left: 50%;
  display: grid;
  justify-items: center;
  margin: 0;
  color: var(--comic-paper);
  line-height: 0.78;
  text-align: center;
  text-shadow:
    4px 4px 0 var(--comic-ink),
    8px 8px 0 rgba(6, 16, 37, 0.52);
  transform: translate(-50%, -50%) rotate(-7deg);
}

.oc-splash-title > span {
  margin: 0 0 5px 14px;
  color: #00e5ff;
  font-size: clamp(15px, 3vw, 23px);
  font-weight: 950;
  letter-spacing: 0.32em;
  -webkit-text-stroke: 0.6px var(--comic-ink);
}

.oc-splash-title strong {
  font-size: clamp(64px, 15vw, 128px);
  font-weight: 950;
  letter-spacing: -0.1em;
  white-space: nowrap;
  -webkit-text-stroke: 2px var(--comic-ink);
}

.oc-splash-title strong span {
  display: inline-block;
  color: #f13b59;
  font-size: 0.62em;
  letter-spacing: -0.06em;
  -webkit-text-stroke: 2px var(--comic-ink);
  transform: rotate(12deg) translateY(-0.15em);
}

.oc-splash-emblem {
  position: absolute;
  right: 5%;
  bottom: 9%;
  width: clamp(48px, 8vw, 76px);
  height: auto;
  transform: rotate(11deg);
  filter: drop-shadow(3px 4px 0 rgba(6, 16, 37, 0.85));
}

.oc-splash-word {
  position: absolute;
  z-index: 1;
  margin: 0;
  color: #fff;
  font-size: clamp(10px, 1.6vw, 14px);
  font-weight: 950;
  letter-spacing: 0.12em;
  text-shadow: 2px 2px 0 var(--comic-ink);
}

.oc-splash-word-anime {
  top: 25%;
  left: 6%;
  transform: rotate(-9deg);
}

.oc-splash-word-play {
  right: 8%;
  bottom: 33%;
  color: var(--comic-yellow);
  transform: rotate(8deg);
}

.oc-splash-word-create {
  bottom: 12%;
  left: 8%;
  transform: rotate(5deg);
}

.oc-splash-word-otaku {
  top: 36%;
  right: 8%;
  color: #fff;
  transform: rotate(8deg);
}

.oc-splash-frame-number {
  position: absolute;
  right: 4%;
  bottom: 4%;
  color: rgba(255, 248, 233, 0.75);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.oc-splash-caption {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 12px;
  width: min(100%, 850px);
  padding: 0 3px;
}

.oc-splash-caption > p {
  margin: 0;
  color: #e5e9f4;
  font-size: clamp(12px, 2vw, 15px);
  font-weight: 700;
}

.oc-splash-loading {
  display: flex;
  align-items: center;
  gap: 4px;
}

.oc-splash-loading span {
  display: block;
  width: 8px;
  height: 8px;
  border: 1px solid #00e5ff;
  background: #00e5ff;
  transform: skew(-14deg);
  animation: oc-splash-panel-pop 900ms ease-in-out infinite;
}

.oc-splash-loading span:nth-child(2) {
  animation-delay: 130ms;
}

.oc-splash-loading span:nth-child(3) {
  animation-delay: 260ms;
}

.oc-splash-loading-label {
  color: rgba(223, 230, 249, 0.55);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.oc-splash-footer {
  justify-content: center;
  font-size: 8px;
  letter-spacing: 0.14em;
  text-align: center;
}

:global(body.oc-splash-active) {
  overflow: hidden;
}

@keyframes oc-splash-page-in {
  from { opacity: 0; transform: translateY(24px) rotate(-4deg) scale(0.96); }
  to { opacity: 1; transform: translateY(0) rotate(-1.1deg) scale(1); }
}

@keyframes oc-splash-lines-in {
  from { opacity: 0; transform: scale(1.2); }
  to { opacity: 0.65; transform: scale(1); }
}

@keyframes oc-splash-sticker-in {
  from { opacity: 0; transform: rotate(27deg) scale(0.5); }
  to { opacity: 1; transform: rotate(11deg) scale(1); }
}

@keyframes oc-splash-impact-in {
  0% { opacity: 0; transform: translate(-50%, -50%) rotate(-24deg) scale(0.35); }
  72% { opacity: 1; transform: translate(-50%, -50%) rotate(-5deg) scale(1.08); }
  100% { opacity: 1; transform: translate(-50%, -50%) rotate(-8deg) scale(1); }
}

@keyframes oc-splash-panel-pop {
  0%, 100% { opacity: 0.45; transform: skew(-14deg) scaleY(0.72); }
  50% { opacity: 1; transform: skew(-14deg) scaleY(1.2); }
}

@media (max-width: 560px) {
  .oc-splash {
    padding-right: max(16px, env(safe-area-inset-right));
    padding-left: max(16px, env(safe-area-inset-left));
  }

  .oc-splash-comic {
    height: min(48vh, 370px);
    min-height: 290px;
  }

  .oc-splash-sticker {
    top: 7%;
    right: 5%;
    width: 70px;
    height: 70px;
    font-size: 7px;
  }

  .oc-splash-kicker {
    top: 8%;
    left: 5%;
    max-width: 44%;
    font-size: 8px;
  }

  .oc-splash-word-anime {
    top: 29%;
    left: 3%;
  }

  .oc-splash-word-play {
    right: 3%;
    bottom: 31%;
  }

  .oc-splash-word-create {
    bottom: 10%;
    left: 4%;
  }

  .oc-splash-word-otaku {
    top: 35%;
    right: 4%;
  }

  .oc-splash-caption {
    grid-template-columns: 1fr auto;
    gap: 9px;
  }

  .oc-splash-caption > p {
    grid-column: 1 / -1;
  }

  .oc-splash-loading-label {
    justify-self: end;
    font-size: 8px;
  }

  .oc-splash-footer {
    font-size: 7px;
    letter-spacing: 0.08em;
  }

  .oc-splash-edition {
    font-size: 8px;
    letter-spacing: 0.12em;
  }
}

@media (prefers-reduced-motion: reduce) {
  .oc-splash-comic,
  .oc-splash-speedlines,
  .oc-splash-sticker,
  .oc-splash-impact,
  .oc-splash-loading span {
    animation: none;
  }

  .oc-splash-impact {
    transform: translate(-50%, -50%) rotate(-8deg) scale(1);
  }
}
</style>
