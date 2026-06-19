use windows::Win32::Media::Audio::{IAudioCaptureClient, IAudioClient};

/// Owns the WASAPI loopback session COM pointers for the capture thread.
/// Exclusively held by a single capture thread; never shared.
pub struct CaptureSession {
    pub audio_client: IAudioClient,
    pub capture_client: IAudioCaptureClient,
    /// Number of channels in the device's native mix format.
    pub channels: u16,
    /// Sample rate reported by GetMixFormat, needed for Hz-accurate FFT bins.
    pub sample_rate: u32,
}

// SAFETY: CaptureSession wraps IAudioClient and IAudioCaptureClient COM
// interface pointers. These are owned exclusively by a single capture thread
// after initialization and are never shared across threads. The COM STA
// thread model is preserved within that thread.
unsafe impl Send for CaptureSession {}
// SAFETY: CaptureSession is exclusively owned by a single capture thread and
// never shared. The COM pointers are accessed only from that owning thread.
unsafe impl Sync for CaptureSession {}

impl Drop for CaptureSession {
    fn drop(&mut self) {
        unsafe {
            let _ = self.audio_client.Stop();
        }
    }
}
