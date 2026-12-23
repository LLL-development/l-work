import { useState } from 'react';
import { Check } from 'lucide-react';
import { View } from '../../../utils/navigationUtils';
import { acpSaveDefaults } from '../../../acp/providers';
import { useModelAndProvider } from '../../ModelAndProviderContext';
import { LLL_BRAND, LLL_MODELS } from '../../../branding/lllConfig';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';

interface ModelsSectionProps {
  setView: (view: View) => void;
}

export default function ModelsSection({ setView }: ModelsSectionProps) {
  const { currentModel, changeModel } = useModelAndProvider();
  const [isSwitching, setIsSwitching] = useState(false);

  const selectPreset = async (presetId: string) => {
    if (isSwitching || presetId === currentModel) return;
    setIsSwitching(true);
    try {
      await changeModel(null, { name: presetId, provider: LLL_BRAND.defaultProvider });
      await acpSaveDefaults(LLL_BRAND.defaultProvider, presetId);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <section id="models" className="space-y-4 pr-4">
      <Card className="pb-2 rounded-lg">
        <CardHeader className="pb-0">
          <CardTitle>思考モード（モデル）の選択</CardTitle>
          <CardDescription>
            作業に合わせて思考モードをワンクリックで切り替えます。
          </CardDescription>
        </CardHeader>
        <CardContent className="px-2 space-y-2">
          {LLL_MODELS.map((preset) => {
            const isSelected = currentModel === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isSwitching}
                onClick={() => selectPreset(preset.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-background-tertiary/60 ${
                  isSelected
                    ? 'border-border-focus bg-background-tertiary'
                    : 'border-border-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-primary font-medium">{preset.label}</span>
                  {isSelected && <Check className="h-4 w-4 flex-shrink-0 text-text-primary" />}
                </div>
                <div className="mt-1 text-xs text-text-secondary">{preset.subtitle}</div>
              </button>
            );
          })}
        </CardContent>
      </Card>
      <Card className="pb-2 rounded-lg">
        <CardHeader className="pb-0">
          <CardTitle>API キー設定</CardTitle>
          <CardDescription>
            LLL から発行された個人用 API キーを設定・変更します。
          </CardDescription>
        </CardHeader>
        <CardContent className="px-2">
          <Button variant="outline" onClick={() => setView('ConfigureProviders')}>
            API キーを設定・変更する
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
