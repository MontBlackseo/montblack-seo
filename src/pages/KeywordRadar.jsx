import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Radar, Search, Lightbulb, HelpCircle, Plus, Sparkles } from "lucide-react";

const generateMockKeywords = () => {
  return [
    { keyword: 'best yoga mat for hot yoga', volume: 8900, difficulty: 42 },
    { keyword: 'yoga mat thickness guide', volume: 5200, difficulty: 35 },
    { keyword: 'yoga mat vs pilates mat', volume: 3800, difficulty: 28 },
    { keyword: 'how to clean yoga mat', volume: 12000, difficulty: 25 },
    { keyword: 'yoga mat material comparison', volume: 4500, difficulty: 38 },
    { keyword: 'travel yoga mat foldable', volume: 6700, difficulty: 45 },
    { keyword: 'extra long yoga mat', volume: 7200, difficulty: 40 },
    { keyword: 'yoga mat for hardwood floors', volume: 3100, difficulty: 32 }
  ];
};

const generateMockFAQs = () => {
  return [
    {
      question: 'What thickness yoga mat is best for beginners?',
      snippet: 'Most beginners prefer 6mm thickness for optimal cushioning and joint protection during practice.'
    },
    {
      question: 'How often should I replace my yoga mat?',
      snippet: 'Replace your yoga mat every 6-12 months with regular use, or when you notice wear and reduced grip.'
    },
    {
      question: 'Can I use a yoga mat for other exercises?',
      snippet: 'Yes, yoga mats work great for pilates, stretching, and bodyweight exercises. For high-intensity workouts, consider a thicker mat.'
    },
    {
      question: 'What is the difference between PVC and TPE yoga mats?',
      snippet: 'TPE mats are eco-friendly and biodegradable, while PVC mats offer better durability and grip but take longer to decompose.'
    },
    {
      question: 'Do I need a yoga towel with my mat?',
      snippet: 'A yoga towel is recommended for hot yoga or if you sweat heavily, providing extra grip and hygiene.'
    }
  ];
};

export default function KeywordRadar() {
  const [seedKeywords, setSeedKeywords] = useState("");
  const [keywords, setKeywords] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [isExpanding, setIsExpanding] = useState(false);

  const handleExpand = async () => {
    setIsExpanding(true);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const mockKeywords = generateMockKeywords();
    const mockFAQs = generateMockFAQs();
    
    setKeywords(mockKeywords);
    setFaqs(mockFAQs);
    setIsExpanding(false);
  };

  const handleAddToBacklog = (keyword) => {
    console.log('Adding to backlog:', keyword);
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Radar className="w-8 h-8 text-purple-600" />
              Keyword Radar
            </h1>
            <p className="text-slate-600 mt-1">Discover new keyword opportunities and content ideas</p>
          </div>
        </div>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-600" />
              Seed Keywords
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Enter seed keywords (comma-separated)
                </label>
                <Input
                  placeholder="e.g., yoga mat, running shoes, protein powder"
                  value={seedKeywords}
                  onChange={(e) => setSeedKeywords(e.target.value)}
                  className="mb-4"
                />
              </div>
              <Button 
                onClick={handleExpand}
                disabled={isExpanding}
                className="w-full md:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg"
              >
                {isExpanding ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                    Expanding Keywords...
                  </>
                ) : (
                  <>
                    <Lightbulb className="w-4 h-4 mr-2" />
                    Expand Keywords
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {keywords.length > 0 && (
          <Card className="shadow-lg border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-semibold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                  Related Keywords
                </span>
                <Badge variant="outline" className="bg-purple-50 text-purple-700">
                  {keywords.length} ideas
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {keywords.map((kw, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center justify-between p-4 bg-gradient-to-br from-slate-50 to-blue-50 rounded-lg border border-slate-200 hover:shadow-md transition-shadow"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{kw.keyword}</p>
                      <div className="flex gap-3 mt-2 text-sm text-slate-600">
                        <span>Vol: {kw.volume.toLocaleString()}</span>
                        <span>•</span>
                        <span>Diff: {kw.difficulty}/100</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddToBacklog(kw.keyword)}
                      className="ml-4 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {faqs.length > 0 && (
          <Card className="shadow-lg border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-semibold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-green-600" />
                  FAQ Opportunities
                </span>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  {faqs.length} questions
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div 
                    key={idx}
                    className="flex items-start justify-between p-4 bg-gradient-to-br from-slate-50 to-green-50 rounded-lg border border-slate-200 hover:shadow-md transition-shadow"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{faq.question}</p>
                      <p className="text-sm text-slate-600 mt-1">{faq.snippet}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddToBacklog(faq.question)}
                      className="ml-4 hover:bg-green-50 hover:text-green-700 hover:border-green-300 flex-shrink-0"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {keywords.length === 0 && faqs.length === 0 && (
          <Card className="shadow-lg border-slate-200">
            <CardContent className="py-16 text-center">
              <Radar className="w-20 h-20 mx-auto text-slate-300 mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">Ready to discover keywords</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Enter seed keywords above and click "Expand Keywords" to discover related keyword opportunities and FAQ ideas
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}