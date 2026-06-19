<script lang="ts">
  import { Widget } from "@seelen-ui/lib";

  let time = $state("");
  let date = $state("");

  function updateClock() {
    const now = new Date();
    time = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    date = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }

  $effect(() => {
    updateClock();
    const interval = setInterval(updateClock, 1000);
    Widget.self.ready();
    return () => clearInterval(interval);
  });
</script>

<div class="clock-weather">
  <div class="time">{time}</div>
  <div class="date">{date}</div>
  <div class="weather">
    <span class="weather-icon">☀️</span>
    <span class="weather-temp">72°F</span>
  </div>
</div>

<style>
  .clock-weather {
    background: rgba(30, 30, 30, 0.7);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-radius: 12px;
    padding: 16px 20px;
    min-width: 180px;
    color: white;
    font-family: system-ui, -apple-system, sans-serif;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .time {
    font-size: 28px;
    font-weight: 600;
    letter-spacing: -0.5px;
    margin-bottom: 4px;
  }

  .date {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.8);
    margin-bottom: 12px;
  }

  .weather {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .weather-icon {
    font-size: 18px;
  }

  .weather-temp {
    font-weight: 500;
  }
</style>
