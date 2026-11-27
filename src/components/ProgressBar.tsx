// =============================================================================
// Horizontal progress bar: "Question 2 of 5 ......... 40%".
// A plain (server-compatible) component — it has no state of its own.
// =============================================================================
type Props = {
  current: number; // 1-based question number
  total: number;
};

export default function ProgressBar({ current, total }: Props) {
  const percent = Math.round((current / total) * 100);

  return (
    <div>
      <div className="mb-1 flex justify-between text-sm text-gray-600 dark:text-gray-400">
        <span>
          Question {current} of {total}
        </span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
