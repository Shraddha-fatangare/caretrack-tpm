import React, { useState } from 'react';
import { RotateCcw, Sliders, X } from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { DEFAULT_FEVER_THRESHOLD_C } from '../../types/caretrack';

interface FacilitySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FacilitySettingsModal: React.FC<FacilitySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, updateFeverThreshold, resetDemoData } = useCareTrack();
  const [thresholdInput, setThresholdInput] = useState<string>(
    state.settings.feverThresholdC.toFixed(1)
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(thresholdInput);
    const res = updateFeverThreshold(val);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update threshold.');
      return;
    }
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Facility Clinical Settings
              </h2>
              <p className="text-xs text-slate-500">
                Configure fever definition & prototype state
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5 p-5">
          <div>
            <label
              htmlFor="fever-threshold-input"
              className="block text-sm font-medium text-slate-700"
            >
              Configurable Fever Threshold (°C)
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Readings at or above this temperature count as fever and reset a patient&apos;s
              consecutive fever-free day counter. Default is {DEFAULT_FEVER_THRESHOLD_C.toFixed(1)}°C.
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                id="fever-threshold-input"
                type="number"
                step="0.1"
                min="36.5"
                max="40.5"
                value={thresholdInput}
                onChange={(e) => {
                  setThresholdInput(e.target.value);
                  setError(null);
                }}
                className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
              <span className="text-sm font-medium text-slate-500">°C</span>
              <button
                type="button"
                onClick={() => setThresholdInput(DEFAULT_FEVER_THRESHOLD_C.toFixed(1))}
                className="ml-auto text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                Use Default (38.0°C)
              </button>
            </div>
            {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Demo Persistence (localStorage)
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Restore realistic initial sample patients, temperature logs, visits, and alerts.
                </p>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo
                </button>
              ) : (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setConfirmReset(false);
                      setThresholdInput(DEFAULT_FEVER_THRESHOLD_C.toFixed(1));
                      onClose();
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0f2342] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16335e]"
            >
              Save Threshold
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
