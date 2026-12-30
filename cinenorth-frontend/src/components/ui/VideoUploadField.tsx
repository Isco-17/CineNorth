import { useCallback, useRef, useState, type ChangeEvent } from 'react'
import { CheckCircle2, Film, RotateCcw, Upload, X } from 'lucide-react'
import { ApiClientError, api } from '../../lib/api'
import { videoUploadSchema } from '../../lib/schemas'
import type { VideoUploadResult } from '../../types'
import { useToast } from './Toast'
import { Button } from './Button'

type UploadStatus = 'idle' | 'uploading' | 'done' | 'error' | 'cancelled'

export function VideoUploadField({
  value,
  onUploaded,
  disabled,
}: {
  value?: string
  onUploaded: (result: VideoUploadResult | null) => void
  disabled?: boolean
}) {
  const { notify } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<UploadStatus>('idle')
  const [error, setError] = useState('')
  const controllerRef = useRef<AbortController | null>(null)

  const startUpload = useCallback(
    async (selected: File) => {
      setFile(selected)
      setError('')
      setProgress(0)
      setStatus('uploading')
      const controller = new AbortController()
      controllerRef.current = controller
      try {
        videoUploadSchema.parse({ type: selected.type, size: selected.size })
        const result = await api.uploads.video(selected, {
          signal: controller.signal,
          onProgress: setProgress,
        })
        setStatus('done')
        setProgress(100)
        onUploaded(result)
        notify('Video uploaded.')
      } catch (caught) {
        if (caught instanceof ApiClientError && caught.code === 'UPLOAD_CANCELLED') {
          setStatus('cancelled')
          notify('Upload cancelled.', 'info')
        } else {
          const validation = caught as { issues?: Array<{ message?: string }> }
          const message = validation.issues?.[0]?.message
            ?? (caught instanceof ApiClientError ? caught.message : 'Could not upload the video.')
          setError(message)
          setStatus('error')
          notify(message, 'error')
        }
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null
      }
    },
    [notify, onUploaded],
  )

  const handleSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (selected) void startUpload(selected)
  }

  const cancel = () => {
    controllerRef.current?.abort()
  }

  const retry = () => {
    if (file) void startUpload(file)
  }

  const clear = () => {
    controllerRef.current?.abort()
    setFile(null)
    setProgress(0)
    setError('')
    setStatus('idle')
    onUploaded(null)
  }

  const uploading = status === 'uploading'
  const done = Boolean(value) && status !== 'uploading'

  return (
    <div className="space-y-3">
      <div
        className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
          done
            ? 'border-success/50 bg-success-soft'
            : status === 'error' || status === 'cancelled'
              ? 'border-error/50 bg-error-soft'
              : 'border-control hover:border-brand-400/60 hover:bg-hover-soft'
        }`}
      >
        {done ? (
          <>
            <CheckCircle2 className="size-8 text-success" />
            <p className="text-sm text-success">Video uploaded successfully</p>
            <div className="flex items-center gap-2">
              <label className="cursor-pointer text-xs text-brand-300 hover:underline">
                Replace video
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  className="sr-only"
                  disabled={disabled}
                  onChange={handleSelect}
                />
              </label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Remove uploaded video"
                onClick={clear}
                icon={<X className="size-3.5" />}
              />
            </div>
          </>
        ) : uploading ? (
          <div className="w-full max-w-sm space-y-3">
            <Film className="mx-auto size-8 text-brand-400" />
            <p className="truncate text-sm font-medium">{file?.name}</p>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-hover"
              role="progressbar"
              aria-label="Video upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-brand-400 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-paper-100/70">
              <span>Uploading… {progress}%</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={cancel}
                icon={<X className="size-3.5" />}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            {status === 'error' || status === 'cancelled' ? (
              <Upload className="size-8 text-error" />
            ) : (
              <Film className="size-8 text-paper-100/30" />
            )}
            <div className="text-center">
              <p className="text-sm font-medium text-paper-100">
                {status === 'error' || status === 'cancelled'
                  ? 'Upload did not finish'
                  : 'Click to select your video file'}
              </p>
              <p className="mt-1 text-xs text-paper-100/70">MP4 or WebM · up to 2 GB</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label className="cursor-pointer text-xs text-brand-300 hover:underline">
                {status === 'error' || status === 'cancelled' ? 'Choose another file' : 'Browse files'}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  className="sr-only"
                  disabled={disabled}
                  onChange={handleSelect}
                />
              </label>
              {status === 'error' && file && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={retry}
                  icon={<RotateCcw className="size-3.5" />}
                >
                  Retry
                </Button>
              )}
            </div>
          </>
        )}
      </div>
      {error && (
        <p className="text-xs text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
