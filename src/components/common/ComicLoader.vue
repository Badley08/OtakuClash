<script setup>
import { translate } from '@/i18n/index.js'

defineProps({
  label: { type: String, required: true },
})
</script>

<template>
  <div class="oc-comic-loader oc-card" role="status" aria-live="polite">
    <div class="oc-comic-loader-art" aria-hidden="true">
      <span class="oc-comic-page oc-comic-page-back"></span>
      <span class="oc-comic-page oc-comic-page-mid"></span>
      <span class="oc-comic-page oc-comic-page-front">
        <img src="/otakuclash-mark.svg" alt="" width="32" height="32" />
      </span>
      <span class="oc-comic-loader-burst">!</span>
    </div>

    <div class="oc-comic-loader-copy">
      <span class="oc-comic-loader-kicker">{{ translate('loading.kicker') }}</span>
      <p>{{ label }}</p>
    </div>

    <span class="oc-comic-loader-dots" aria-hidden="true">
      <i></i><i></i><i></i>
    </span>
  </div>
</template>

<style scoped>
.oc-comic-loader {
  display: flex;
  min-height: 92px;
  align-items: center;
  gap: 16px;
  padding: 15px 18px;
  overflow: hidden;
  border-color: rgba(0, 229, 255, 0.42);
  background:
    radial-gradient(circle at 16% 50%, rgba(31, 107, 255, 0.18), transparent 27%),
    linear-gradient(112deg, rgba(15, 22, 53, 0.98), rgba(7, 11, 31, 0.97));
}

.oc-comic-loader-art {
  position: relative;
  flex: none;
  width: 61px;
  height: 54px;
}

.oc-comic-page {
  position: absolute;
  display: grid;
  width: 34px;
  height: 45px;
  place-items: center;
  border: 2px solid #fff8e9;
  clip-path: polygon(8% 0, 100% 0, 92% 91%, 0 100%);
  box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.38);
}

.oc-comic-page-back {
  top: 5px;
  left: 3px;
  background: #f13b59;
  transform: rotate(-15deg);
  animation: oc-page-flip-back 1.25s ease-in-out infinite;
}

.oc-comic-page-mid {
  top: 2px;
  left: 15px;
  background: #00b7c9;
  transform: rotate(8deg);
  animation: oc-page-flip-mid 1.25s 120ms ease-in-out infinite;
}

.oc-comic-page-front {
  top: 6px;
  left: 25px;
  background: #ffd443;
  transform: rotate(17deg);
  animation: oc-page-flip-front 1.25s 240ms ease-in-out infinite;
}

.oc-comic-page-front img {
  width: 25px;
  height: 25px;
  filter: drop-shadow(1px 2px 0 rgba(6, 16, 37, 0.72));
}

.oc-comic-loader-burst {
  position: absolute;
  top: -5px;
  right: 1px;
  display: grid;
  width: 19px;
  height: 21px;
  place-items: center;
  background: #fff8e9;
  color: #f13b59;
  font-size: 13px;
  font-weight: 950;
  clip-path: polygon(50% 0, 62% 27%, 93% 15%, 79% 46%, 100% 61%, 68% 66%, 62% 100%, 42% 74%, 12% 94%, 25% 62%, 0 43%, 34% 37%);
  animation: oc-loader-burst 1.25s 320ms ease-in-out infinite;
}

.oc-comic-loader-copy {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.oc-comic-loader-kicker {
  color: var(--cyan);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.oc-comic-loader-copy p {
  margin: 0;
  color: #fff8e9;
  font-size: 13px;
  font-weight: 750;
  line-height: 1.4;
}

.oc-comic-loader-dots {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}

.oc-comic-loader-dots i {
  width: 6px;
  height: 12px;
  background: var(--cyan);
  transform: skew(-14deg) scaleY(0.55);
  animation: oc-loader-dot 720ms ease-in-out infinite;
}

.oc-comic-loader-dots i:nth-child(2) {
  animation-delay: 120ms;
  background: #ffd443;
}

.oc-comic-loader-dots i:nth-child(3) {
  animation-delay: 240ms;
  background: #f13b59;
}

@keyframes oc-page-flip-back {
  0%, 100% { transform: translateX(0) rotate(-15deg); }
  50% { transform: translateX(-3px) rotate(-22deg); }
}

@keyframes oc-page-flip-mid {
  0%, 100% { transform: translateY(0) rotate(8deg); }
  50% { transform: translateY(-3px) rotate(1deg); }
}

@keyframes oc-page-flip-front {
  0%, 100% { transform: translateX(0) rotate(17deg); }
  50% { transform: translateX(3px) rotate(23deg); }
}

@keyframes oc-loader-burst {
  0%, 100% { transform: scale(0.82) rotate(-8deg); }
  50% { transform: scale(1.12) rotate(9deg); }
}

@keyframes oc-loader-dot {
  0%, 100% { transform: skew(-14deg) scaleY(0.55); }
  50% { transform: skew(-14deg) scaleY(1.1); }
}

@media (max-width: 420px) {
  .oc-comic-loader {
    gap: 12px;
    padding: 13px;
  }

  .oc-comic-loader-kicker {
    font-size: 7px;
    letter-spacing: 0.1em;
  }

  .oc-comic-loader-copy p {
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .oc-comic-page,
  .oc-comic-loader-burst,
  .oc-comic-loader-dots i {
    animation: none;
  }
}
</style>
