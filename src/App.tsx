import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FeedbackPage } from '@/pages/feedback-page';
import { LoginPage } from '@/pages/login-page';
import { Toaster } from '@/components/ui/toaster';
import { AssignPage } from './pages/assign-page';
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
const queryClient = new QueryClient();

const App = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <Routes>
                    <Route path="/">
                        <Route index element={<LoginPage />} />
                        <Route path="resume" element={<FeedbackPage />} />
                        <Route path="assign" element={<AssignPage />} />
                    </Route>
                </Routes>
            </BrowserRouter>
            <Toaster />
        </QueryClientProvider>
    );
};

export default App;
