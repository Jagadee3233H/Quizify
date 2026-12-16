import { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, Sparkles, FileUp } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import toast from '../ui/Toast';

const sampleCsv = `What is the capital of France?,London,Paris,Berlin,Madrid,1,2,easy,Paris is the capital city of France.
Which of the following are prime numbers?,2,4,5,9,"0,2",3,medium,2 and 5 are prime numbers.
Water boils at 100 degrees Celsius at sea level.,True,False,,,0,1,easy,Standard boiling point of water at 1 atm is 100C.`;

const parseCorrectToken = (token) => {
  const cleaned = (token || '').trim().toUpperCase();
  if (/^[A-F]$/.test(cleaned)) {
    return cleaned.charCodeAt(0) - 65;
  }
  const num = Number(cleaned);
  return Number.isNaN(num) ? 0 : Math.max(0, Math.min(5, num));
};

export default function BulkImportModal({ isOpen, onClose, onImport }) {
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const parseCsvLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawText(text);
      toast.success(`Loaded "${file.name}"`);
    } catch {
      toast.error('Failed to read file');
    } finally {
      e.target.value = '';
    }
  };

  const handleImport = async () => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      toast.error('Paste CSV/JSON questions or upload a file first');
      return;
    }

    let parsed = [];
    try {
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const json = JSON.parse(trimmed);
        const list = Array.isArray(json) ? json : json.questions;
        if (!Array.isArray(list)) {
          throw new Error('JSON must be an array or an object with a questions array');
        }
        parsed = list.map((item) => ({
          questionType: item.questionType || 'multiple_choice',
          questionText: (item.questionText || item.question || '').trim(),
          options: (item.options || []).map((o) => (typeof o === 'string' ? o : o.text)),
          correctAnswer: Number(item.correctAnswer ?? 0),
          correctAnswers: Array.isArray(item.correctAnswers) ? item.correctAnswers : [],
          acceptedAnswers: Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers : [],
          acceptedAnswersText: Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers.join(', ') : '',
          marks: Math.max(1, Number(item.marks) || 1),
          timeLimit: Math.max(5, Number(item.timeLimit) || 30),
          difficulty: ['easy', 'medium', 'hard'].includes((item.difficulty || '').toLowerCase())
            ? item.difficulty.toLowerCase()
            : 'medium',
          explanation: item.explanation || '',
        }));
      } else {
        const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
        const dataLines = lines.filter((line, idx) => {
          if (idx !== 0) return true;
          const cols = parseCsvLine(line).map((c) => c.toLowerCase());
          return !(cols[0] === 'question' || cols[0] === 'questiontext' || cols[1] === 'optiona');
        });
        parsed = dataLines.map((line) => {
          const [qText, optA, optB, optC, optD, correctCol, marksCol, diffCol, expCol] = parseCsvLine(line);
          const options = [optA, optB, optC, optD].filter(Boolean);
          const isMulti = (correctCol || '').includes(',');
          const multiIndices = isMulti
            ? correctCol.split(',').map(parseCorrectToken)
            : [];
          const isTrueFalse = options.length === 2 && options[0].toLowerCase() === 'true' && options[1].toLowerCase() === 'false';
          return {
            questionType: isMulti ? 'multi_select' : isTrueFalse ? 'true_false' : 'multiple_choice',
            questionText: qText || 'Untitled Question',
            options: options.length >= 2 ? options : [optA || 'Option A', optB || 'Option B'],
            correctAnswer: isMulti ? (multiIndices[0] ?? 0) : parseCorrectToken(correctCol),
            correctAnswers: multiIndices,
            acceptedAnswers: [],
            acceptedAnswersText: '',
            marks: Math.max(1, Number(marksCol) || 1),
            timeLimit: 30,
            difficulty: ['easy', 'medium', 'hard'].includes((diffCol || '').toLowerCase()) ? diffCol.toLowerCase() : 'medium',
            explanation: expCol || '',
          };
        });
      }

      if (!parsed.length) {
        toast.error('No valid questions found');
        return;
      }
    } catch {
      toast.error('Invalid format. Check CSV columns or JSON syntax.');
      return;
    }

    setImporting(true);
    try {
      await onImport(parsed);
      setRawText('');
      onClose();
    } catch (error) {
      toast.error(error?.response?.data?.errors?.[0]?.message || error?.response?.data?.message || error?.message || 'Failed to import questions');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bulk Import Questions (CSV / JSON)" size="lg">
      <div className="space-y-4">
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600 space-y-1">
          <p className="font-semibold text-gray-900 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-primary-500" />
            CSV Format (one question per line):
          </p>
          <p className="font-mono break-all">
            Question, OptionA, OptionB, OptionC, OptionD, CorrectIndex(0-3, A-D, or &quot;0,2&quot;), Marks, Difficulty, Explanation
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              leftIcon={<FileUp className="w-4 h-4" />}
            >
              Upload CSV / JSON File
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setRawText(sampleCsv)}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Load Sample Template
          </Button>
        </div>

        <textarea
          rows={7}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Paste CSV lines or a JSON array of questions..."
          className="input font-mono text-xs"
        />

        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button type="button" loading={importing} onClick={handleImport} leftIcon={<Upload className="w-4 h-4" />}>
            Import Questions
          </Button>
        </div>
      </div>
    </Modal>
  );
}
