import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CatalogProvider } from "@/context/CatalogContext";
import { UploadQueueProvider } from "@/context/UploadQueueContext";
import { AuthProvider } from "@/context/AuthContext";
import { SettingsProvider } from "@/context/SettingsContext";
import AppLayout from "@/components/AppLayout";
import HomePage from "@/pages/HomePage";
import VideoDetailPage from "@/pages/VideoDetailPage";
import PerformersPage from "@/pages/PerformersPage";
import PerformerProfilePage from "@/pages/PerformerProfilePage";
import TagsPage from "@/pages/TagsPage";
import TagDetailPage from "@/pages/TagDetailPage";
import CollectionsPage from "@/pages/CollectionsPage";
import CollectionDetailPage from "@/pages/CollectionDetailPage";
import SearchPage from "@/pages/SearchPage";
import DashboardPage from "@/pages/DashboardPage";
import AddVideosPage from "@/pages/AddVideosPage";
import ProfilePage from "@/pages/ProfilePage";
import SavedVideosPage from "@/pages/SavedVideosPage";
import VideosPage from "@/pages/VideosPage";
import NotFound from "@/pages/NotFound";
import IdleSignOut from "@/components/IdleSignOut";
import VaultGate from "@/components/VaultGate";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter>
        <AuthProvider>
        <VaultGate>
        <SettingsProvider>
        <CatalogProvider>
        <UploadQueueProvider>
          <IdleSignOut />
          <AppLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/videos" element={<VideosPage />} />
              <Route path="/favourites" element={<SavedVideosPage list="favourites" />} />
              <Route path="/watch-later" element={<SavedVideosPage list="watch-later" />} />
              <Route path="/history" element={<SavedVideosPage list="history" />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/video/:id" element={<VideoDetailPage />} />
              <Route path="/performers" element={<PerformersPage />} />
              <Route path="/performer/:id" element={<PerformerProfilePage />} />
              <Route path="/tags" element={<TagsPage />} />
              <Route path="/tag/:id" element={<TagDetailPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/collection/:id" element={<CollectionDetailPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard/upload" element={<AddVideosPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </UploadQueueProvider>
        </CatalogProvider>
        </SettingsProvider>
        </VaultGate>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
