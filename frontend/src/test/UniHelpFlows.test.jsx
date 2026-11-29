import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../api/unihelpApi.js', () => ({
  initCsrf: vi.fn().mockResolvedValue(null),
  getCurrentUser: vi.fn().mockResolvedValue(null),
  register: vi.fn(),
  verifyEmail: vi.fn(),
  login: vi.fn(),
  logout: vi.fn().mockResolvedValue(null),
  searchPosts: vi.fn(),
  getPostDetail: vi.fn(),
  createPost: vi.fn(),
  updatePost: vi.fn(),
  deletePost: vi.fn(),
  resolvePost: vi.fn(),
  startConversation: vi.fn(),
  listConversations: vi.fn(),
  getConversationMessages: vi.fn(),
  sendMessage: vi.fn(),
  submitReport: vi.fn(),
  listReportedPosts: vi.fn(),
  listAuditLog: vi.fn(),
  moderatePost: vi.fn(),
  setUserSuspension: vi.fn(),
}));

import * as api from '../api/unihelpApi.js';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import FeedPage from '../pages/FeedPage.jsx';
import PostFormPage from '../pages/PostFormPage.jsx';
import PostDetailPage from '../pages/PostDetailPage.jsx';
import ConversationPage from '../pages/ConversationPage.jsx';
import AdminReportsPage from '../pages/AdminReportsPage.jsx';

function renderWithProviders(
  ui,
  { initialEntries = ['/'], initialLang = 'tr', initialTheme = 'light', initialUser = null } = {},
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider initialTheme={initialTheme}>
        <LanguageProvider initialLang={initialLang}>
          <AuthProvider initialUser={initialUser}>{ui}</AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.dataset.theme = 'light';
  document.documentElement.lang = 'tr';
  api.initCsrf.mockResolvedValue(null);
  api.getCurrentUser.mockResolvedValue(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('UniHelp Frontend — i18n, Theme, Security & Functional Flows', () => {
  it('1. defaults to Turkish on HomePage, switches to English via EN toggle, and persists to localStorage', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App initialUser={null} />
      </MemoryRouter>,
    );

    expect(document.documentElement.lang).toBe('tr');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Kampüste paylaş/i);
    expect(screen.getByRole('link', { name: /Kampüse Giriş Yap/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem('unihelp_lang')).toBe('en');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Share, cooperate/i);
    expect(screen.getByRole('link', { name: /Enter Campus/i })).toBeInTheDocument();
  });

  it('2. toggles dark and light themes via header button and persists unihelp_theme', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App initialUser={null} initialTheme="light" initialLang="tr" />
      </MemoryRouter>,
    );

    expect(document.documentElement.dataset.theme).toBe('light');

    const toggleToDark = screen.getByRole('button', { name: /Koyu temaya geç/i });
    await user.click(toggleToDark);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('unihelp_theme')).toBe('dark');

    const toggleToLight = screen.getByRole('button', { name: /Açık temaya geç/i });
    await user.click(toggleToLight);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('unihelp_theme')).toBe('light');
  });

  it('3. renders guest HomePage at / with interactive showcase and makes ZERO searchPosts calls', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App initialUser={null} initialLang="tr" />
      </MemoryRouter>,
    );

    expect(screen.getByText('Mavi Şemsiye')).toBeInTheDocument();
    expect(screen.getByText(/E-posta gizli · Özel sohbet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Yardımlaşma' }));
    expect(screen.getByText('Yazılım Mühendisliği Kitabı')).toBeInTheDocument();
    expect(screen.getByText(/PineHawk214 → GreenFox107/)).toBeInTheDocument();

    expect(api.searchPosts).not.toHaveBeenCalled();
  });

  it('4. redirects unauthenticated direct visit to /feed straight to /login without calling searchPosts', async () => {
    render(
      <MemoryRouter initialEntries={['/feed']}>
        <App initialUser={null} initialLang="en" />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Log In with University E-mail/i })).toBeInTheDocument();
    expect(api.searchPosts).not.toHaveBeenCalled();
  });

  it('5. TC-01 (EN): RegisterPage shows exact PA-2 error on non-university domain and stays on /register', async () => {
    const user = userEvent.setup();
    api.register.mockRejectedValueOnce(
      Object.assign(new Error('A verified university e-mail address is required'), { status: 400 }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      { initialEntries: ['/register'], initialLang: 'en' },
    );

    await user.type(screen.getByLabelText('University e-mail', { selector: 'input' }), 'outsider@gmail.com');
    await user.type(screen.getByLabelText('Create password', { selector: 'input' }), 'ValidPass1');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('A verified university e-mail address is required');
    expect(screen.getByRole('heading', { name: /Register with University E-mail/i })).toBeInTheDocument();
  });

  it('6. TC-01 (TR): RegisterPage maps RFC 9457 error to Turkish and updates password checklist live', async () => {
    const user = userEvent.setup();
    api.register.mockRejectedValueOnce(
      Object.assign(new Error('A verified university e-mail address is required'), { status: 400 }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      { initialEntries: ['/register'], initialLang: 'tr' },
    );

    await user.type(screen.getByLabelText(/Üniversite e-posta adresi/i), 'outsider@gmail.com');
    await user.type(screen.getByLabelText(/Şifre oluştur/i), 'ValidPass1');

    expect(screen.getByText(/8–72 karakter uzunluğunda/i).closest('li')).toHaveClass('is-met');
    expect(screen.getByText(/En az 1 büyük harf/i).closest('li')).toHaveClass('is-met');
    expect(screen.getByText(/En az 1 rakam/i).closest('li')).toHaveClass('is-met');

    await user.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Doğrulanmış bir üniversite e-posta adresi (@etu.edu.tr) gereklidir.',
    );
  });

  it('7. UC1 verification: RegisterPage handles /verify?token=... and links to /login', async () => {
    const user = userEvent.setup();
    api.verifyEmail.mockResolvedValueOnce({ message: 'Account activated successfully.' });

    renderWithProviders(
      <Routes>
        <Route path="/verify" element={<RegisterPage />} />
      </Routes>,
      { initialEntries: ['/verify?token=abc-verify-token'], initialLang: 'en' },
    );

    expect(screen.getByRole('heading', { name: /Verify University E-mail/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm verification link/i }));

    expect(api.verifyEmail).toHaveBeenCalledWith('abc-verify-token');
    expect(await screen.findByRole('status')).toHaveTextContent('Account activated successfully.');
    expect(screen.getByRole('link', { name: /Proceed to login/i })).toHaveAttribute('href', '/login');
  });

  it('8. TC-02 (EN & TR): LoginPage renders exact 423 lockout error in role="alert"', async () => {
    const user = userEvent.setup();
    api.login.mockRejectedValueOnce(
      Object.assign(new Error('Account locked. Try again in 15 minutes.'), { status: 423 }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      { initialEntries: ['/login'], initialLang: 'en' },
    );

    await user.type(screen.getByLabelText('University e-mail', { selector: 'input' }), 'student@etu.edu.tr');
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'WrongPass9');
    await user.click(screen.getByRole('button', { name: /Log in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Account locked. Try again in 15 minutes.');
  });

  it('9. TC-06 (EN): FeedPage searches nonexistentkeyword12345 and renders exact "No posts found"', async () => {
    const user = userEvent.setup();
    api.searchPosts.mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      last: true,
    });

    renderWithProviders(<FeedPage initialPosts={[]} />, { initialLang: 'en' });

    await user.type(screen.getByLabelText(/Keyword/i), 'nonexistentkeyword12345');
    await user.click(screen.getByRole('button', { name: /Apply filters/i }));

    expect(api.searchPosts).toHaveBeenCalledWith(
      expect.objectContaining({ keyword: 'nonexistentkeyword12345', status: 'ACTIVE', page: 0 }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('No posts found');
  });

  it('10. TC-06 (TR): FeedPage searches nonexistentkeyword12345 and renders exact "İlan bulunamadı"', async () => {
    const user = userEvent.setup();
    api.searchPosts.mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      last: true,
    });

    renderWithProviders(<FeedPage initialPosts={[]} />, { initialLang: 'tr' });

    await user.type(screen.getByLabelText(/Anahtar kelime/i), 'nonexistentkeyword12345');
    await user.click(screen.getByRole('button', { name: /Filtrele/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('İlan bulunamadı');
  });

  it('11. FR-10: PostFormPage rejects non-JPEG/PNG and > 5 MB files client-side', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/posts/new" element={<PostFormPage />} />
      </Routes>,
      { initialEntries: ['/posts/new'], initialLang: 'en' },
    );

    const fileInput = screen.getByLabelText(/Optional image/i);

    const pdfFile = new File(['%PDF-1.4'], 'notes.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Only JPEG or PNG images are allowed/i);

    const oversized = new File([new Uint8Array(5_000_001)], 'huge.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [oversized] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Image size must not exceed 5 MB/i);

    expect(api.createPost).not.toHaveBeenCalled();
  });

  it('12. PostFormPage edit mode pre-fills from getPostDetail and saves via updatePost', async () => {
    const user = userEvent.setup();
    api.getPostDetail.mockResolvedValueOnce({
      id: 99,
      category: 'STUDENT_COOPERATION',
      subtype: 'BOOK',
      title: 'Algorithms Textbook',
      description: 'Third edition available to lend for two weeks.',
      locationText: 'Engineering Building',
      imageUrl: null,
    });
    api.updatePost.mockResolvedValueOnce({ id: 99 });
    const onSaved = vi.fn();

    renderWithProviders(
      <Routes>
        <Route path="/posts/:id/edit" element={<PostFormPage onSaved={onSaved} />} />
      </Routes>,
      { initialEntries: ['/posts/99/edit'], initialLang: 'en' },
    );

    expect(await screen.findByDisplayValue('Algorithms Textbook')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Engineering Building')).toBeInTheDocument();
    expect(screen.getByLabelText(/Category/i)).toHaveValue('STUDENT_COOPERATION');
    expect(screen.getByLabelText(/Sub-type/i)).toHaveValue('BOOK');

    await user.click(screen.getByRole('button', { name: /Save changes/i }));

    await waitFor(() => {
      expect(api.updatePost).toHaveBeenCalledWith(
        '99',
        expect.objectContaining({
          category: 'STUDENT_COOPERATION',
          subtype: 'BOOK',
          title: 'Algorithms Textbook',
        }),
        null,
      );
    });
    expect(onSaved).toHaveBeenCalledWith({ id: 99 });
  });

  it('13. FR-12: PostDetailPage disables message textarea and submit button when status is RESOLVED', () => {
    const resolvedPost = {
      id: 55,
      title: 'Found blue notebook',
      description: 'Already returned to owner.',
      category: 'LOST_FOUND',
      subtype: 'FOUND',
      status: 'RESOLVED',
      locationText: 'Main Library',
      imageUrl: null,
      authorAlias: 'BlueOwl482',
      createdAt: '2026-11-15T09:30:00Z',
      updatedAt: '2026-11-15T10:30:00Z',
    };

    renderWithProviders(<PostDetailPage post={resolvedPost} isAuthor={false} />, {
      initialLang: 'en',
      initialUser: { displayAlias: 'GreenFox107', role: 'STUDENT' },
    });

    expect(screen.getByLabelText(/Private message/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /Send message/i })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(
      'This post is Resolved and no longer accepts new messages.',
    );
  });

  it('14. TC-05 (part 1a): PostDetailPage + ReportDialog surface exact 409 duplicate report error in EN', async () => {
    const user = userEvent.setup();
    api.submitReport.mockRejectedValueOnce(
      Object.assign(new Error('You have already reported this post.'), { status: 409 }),
    );

    const activePost = {
      id: 42,
      title: 'Lost blue umbrella',
      description: 'Left near library entrance.',
      category: 'LOST_FOUND',
      subtype: 'LOST',
      status: 'ACTIVE',
      locationText: 'Main Library',
      imageUrl: null,
      authorAlias: 'BlueOwl482',
      createdAt: '2026-11-15T09:30:00Z',
    };

    renderWithProviders(<PostDetailPage post={activePost} isAuthor={false} />, {
      initialLang: 'en',
      initialUser: { displayAlias: 'GreenFox107', role: 'STUDENT' },
    });

    await user.click(screen.getByRole('button', { name: /Report post/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Submit report/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have already reported this post.',
    );
  });

  it('15. TC-05 (part 1b): FeedPage + ReportDialog translate 409 error in TR and support Escape to close', async () => {
    const user = userEvent.setup();
    api.submitReport.mockRejectedValueOnce(
      Object.assign(new Error('You have already reported this post.'), { status: 409 }),
    );

    const posts = [
      {
        id: 42,
        title: 'Mavi Şemsiye',
        descriptionSnippet: 'Kütüphane girişinde unutuldu.',
        category: 'LOST_FOUND',
        subtype: 'LOST',
        status: 'ACTIVE',
        createdAt: '2026-11-15T09:30:00Z',
        authorAlias: 'BlueOwl482',
      },
    ];

    renderWithProviders(<FeedPage initialPosts={posts} />, { initialLang: 'tr' });

    await user.click(screen.getByRole('button', { name: /Şikayet Et/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Şikayet Et/i }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Şikayeti Gönder/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Bu ilanı daha önce şikayet ettiniz.');
  });

  it('16. TC-05 (part 2): AdminReportsPage shows auto-hidden alert, expands reports, executes actions, loads Audit Log, and exposes ZERO e-mails', async () => {
    const user = userEvent.setup();
    const queue = [
      {
        postId: 42,
        title: 'Suspicious laptop listing',
        status: 'HIDDEN',
        authorId: 7,
        authorAlias: 'BlueOwl482',
        openReportCount: 4,
        alert: true,
        reports: [
          {
            reportId: 118,
            reason: 'FRAUD',
            comment: 'Asks for deposit in advance.',
            reporterAlias: 'GreenFox107',
            reviewed: false,
            createdAt: '2026-11-15T10:15:00Z',
          },
        ],
      },
    ];

    api.moderatePost
      .mockResolvedValueOnce({ ...queue[0], status: 'ACTIVE', alert: false, openReportCount: 0 })
      .mockResolvedValueOnce(null);
    api.setUserSuspension.mockResolvedValueOnce({
      userId: 7,
      displayAlias: 'BlueOwl482',
      status: 'SUSPENDED',
    });
    api.listAuditLog.mockResolvedValueOnce({
      content: [
        {
          id: 1,
          adminAlias: 'CampusAdmin01',
          action: 'POST_RESTORED',
          targetType: 'POST',
          targetId: 42,
          details: 'Verified legitimate post',
          createdAt: '2026-11-15T11:00:00Z',
        },
      ],
    });

    const { container } = renderWithProviders(<AdminReportsPage initialQueue={queue} />, {
      initialLang: 'en',
    });

    expect(screen.getByText('Auto-hidden alert (>3 reports)')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/@etu\.edu\.tr/i);

    await user.click(screen.getByRole('button', { name: /View reports/i }));
    expect(screen.getByText('Asks for deposit in advance.')).toBeInTheDocument();
    expect(screen.getByText(/GreenFox107/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(api.moderatePost).toHaveBeenCalledWith(42, 'RESTORE');
    expect(await screen.findByRole('status')).toHaveTextContent(/Action RESTORE applied to post #42/i);

    await user.click(screen.getByRole('button', { name: 'Suspend' }));
    expect(api.setUserSuspension).toHaveBeenCalledWith(7, true);
    expect(await screen.findByRole('status')).toHaveTextContent(/Account BlueOwl482 is now Suspended/i);

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(api.moderatePost).toHaveBeenCalledWith(42, 'REMOVE');
    expect(screen.queryByText('Suspicious laptop listing')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Audit Log' }));
    expect(api.listAuditLog).toHaveBeenCalledWith(0);
    expect(await screen.findByText('POST_RESTORED')).toBeInTheDocument();
    expect(screen.getByText('CampusAdmin01')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/@/);
  });

  it('17. ConversationPage loads live conversations & messages and surfaces 409 resolved post error', async () => {
    const user = userEvent.setup();
    api.listConversations.mockResolvedValueOnce([
      {
        id: 7,
        postId: 42,
        postTitle: 'Lost blue umbrella',
        counterpartAlias: 'BlueOwl482',
        lastMessagePreview: 'Found near library',
        lastMessageAt: '2026-11-15T10:15:00Z',
        unreadCount: 2,
      },
    ]);
    api.getConversationMessages.mockResolvedValueOnce([
      {
        id: 31,
        conversationId: 7,
        senderAlias: 'BlueOwl482',
        sentByMe: false,
        content: 'Is it still available?',
        sentAt: '2026-11-15T10:15:00Z',
      },
    ]);
    api.sendMessage.mockRejectedValueOnce(
      Object.assign(new Error('This post is Resolved and no longer accepts new messages.'), {
        status: 409,
      }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/conversations" element={<ConversationPage />} />
      </Routes>,
      { initialEntries: ['/conversations'], initialLang: 'en' },
    );

    expect(await screen.findByText('Is it still available?')).toBeInTheDocument();
    expect(screen.queryByText(/2 unread/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Message/i), 'Checking in again');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This post is Resolved and no longer accepts new messages.',
    );
  });

  it('18. App shell displays admin displayAlias, ADMIN badge, and Admin Queue without exposing e-mail', async () => {
    api.searchPosts.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, last: true });

    const { container } = render(
      <MemoryRouter initialEntries={['/feed']}>
        <App
          initialLang="en"
          initialUser={{
            email: 'secret.admin@etu.edu.tr',
            displayAlias: 'SilverEagle901',
            role: 'ADMIN',
            status: 'ACTIVE',
          }}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText('No posts found')).toBeInTheDocument();
    expect(screen.getByText('SilverEagle901')).toBeInTheDocument();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin Queue' })).toHaveAttribute(
      'href',
      '/admin/reports',
    );
    expect(container.textContent).not.toContain('secret.admin@etu.edu.tr');
    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Log In' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument();
  });

  it('19. authenticated student nav replaces guest links with Akış / İlan Ver / Sohbetler and hides self-report on own post', async () => {
    api.searchPosts.mockResolvedValue({
      content: [
        {
          id: 77,
          title: 'Kendi İlanım',
          descriptionSnippet: 'Mühendislik binasında kaybolan kulaklık.',
          category: 'LOST_FOUND',
          subtype: 'LOST',
          status: 'ACTIVE',
          createdAt: '2026-11-15T09:30:00Z',
          authorAlias: 'BlueOwl482',
        },
      ],
      totalElements: 1,
      totalPages: 1,
      last: true,
    });

    render(
      <MemoryRouter initialEntries={['/feed']}>
        <App
          initialLang="tr"
          initialUser={{
            displayAlias: 'BlueOwl482',
            role: 'STUDENT',
            status: 'ACTIVE',
          }}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Kendi İlanım')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Akış' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'İlan Ver' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sohbetler' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ana Sayfa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Giriş Yap' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Kayıt Ol' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Moderasyon' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Şikayet Et/i })).not.toBeInTheDocument();
  });

  it('20. renders public bilingual Privacy, Terms, and Cookie Policy pages from footer links without auth', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App initialUser={null} initialLang="tr" />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('link', { name: 'Gizlilik & KVKK' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Gizlilik Politikası/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Kampüs Kullanım Kuralları' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Kampüs Kullanım Kuralları/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Campus Terms of Use/i }),
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Cookie Policy' })[0]);
    expect(
      await screen.findByRole('heading', { level: 1, name: /Cookie & Local Storage Policy/i }),
    ).toBeInTheDocument();
    expect(api.searchPosts).not.toHaveBeenCalled();
  });

  it('21. unihelpApi attaches X-XSRF-TOKEN on mutating requests and handles 204 safely', async () => {
    const realApi = await vi.importActual('../api/unihelpApi.js');
    document.cookie = 'XSRF-TOKEN=csrf-token-789';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      text: vi.fn().mockResolvedValue(''),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await realApi.deletePost(42);
    expect(result).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/posts/42',
      expect.objectContaining({
        method: 'DELETE',
        credentials: 'include',
        headers: expect.objectContaining({
          'X-XSRF-TOKEN': 'csrf-token-789',
        }),
      }),
    );

    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('22. UC2 (FR-09): PostFormPage submits a new post with valid fields and calls createPost', async () => {
    const user = userEvent.setup();
    api.createPost.mockResolvedValueOnce({ id: 105 });
    const onSaved = vi.fn();

    renderWithProviders(
      <Routes>
        <Route path="/posts/new" element={<PostFormPage onSaved={onSaved} />} />
      </Routes>,
      {
        initialEntries: ['/posts/new'],
        initialLang: 'en',
        initialUser: { displayAlias: 'BlueOwl482', role: 'STUDENT' },
      },
    );

    await user.selectOptions(screen.getByLabelText(/Category/i), 'STUDENT_COOPERATION');
    await user.selectOptions(screen.getByLabelText(/Sub-type/i), 'ROOMMATE');
    await user.type(screen.getByLabelText(/Title/i), 'Roommate wanted near campus');
    await user.type(screen.getByLabelText(/Description/i), 'Bright 2+1 apartment 10 min from TOBB ETU.');
    await user.type(screen.getByLabelText(/Location/i), 'Sogutozu');
    await user.click(screen.getByRole('button', { name: /Publish post/i }));

    await waitFor(() => {
      expect(api.createPost).toHaveBeenCalledWith(
        {
          category: 'STUDENT_COOPERATION',
          subtype: 'ROOMMATE',
          title: 'Roommate wanted near campus',
          description: 'Bright 2+1 apartment 10 min from TOBB ETU.',
          locationText: 'Sogutozu',
        },
        null,
      );
    });
    expect(onSaved).toHaveBeenCalledWith({ id: 105 });
  });

  it('23. UC2 (FR-11, FR-12): PostDetailPage lets the author resolve and delete their post after confirmation', async () => {
    const user = userEvent.setup();
    const ownPost = {
      id: 88,
      title: 'Lost silver calculator',
      description: 'Left in room 204 after calculus quiz.',
      category: 'LOST_FOUND',
      subtype: 'LOST',
      status: 'ACTIVE',
      locationText: 'Engineering 204',
      imageUrl: null,
      authorAlias: 'BlueOwl482',
      createdAt: '2026-11-15T09:30:00Z',
    };

    api.resolvePost.mockResolvedValueOnce({ ...ownPost, status: 'RESOLVED' });
    api.deletePost.mockResolvedValueOnce(null);

    renderWithProviders(
      <Routes>
        <Route path="/posts/:id" element={<PostDetailPage post={ownPost} />} />
        <Route path="/feed" element={<h1>Returned To Feed</h1>} />
      </Routes>,
      {
        initialEntries: ['/posts/88'],
        initialLang: 'en',
        initialUser: { displayAlias: 'BlueOwl482', role: 'STUDENT' },
      },
    );

    // Author sees management controls and cannot report own post
    expect(screen.queryByRole('button', { name: /Report post/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Edit post/i })).toHaveAttribute('href', '/posts/88/edit');

    await user.click(screen.getByRole('button', { name: /Mark as Resolved/i }));
    expect(api.resolvePost).toHaveBeenCalledWith(88);
    expect(await screen.findByRole('status')).toHaveTextContent(/Post marked as Resolved/i);

    await user.click(screen.getByRole('button', { name: /Delete post/i }));
    expect(api.deletePost).not.toHaveBeenCalled();

    await user.click(await screen.findByRole('button', { name: /Yes, delete/i }));
    await waitFor(() => {
      expect(api.deletePost).toHaveBeenCalledWith(88);
    });
    expect(await screen.findByRole('heading', { name: 'Returned To Feed' })).toBeInTheDocument();
  });

  it('24. Security (FR-13, NFR-03): renders HTML/script payloads as escaped plain text with zero script execution', () => {
    const xssPayload = '<script>window.__xss=true</script><img src=x onerror="window.__xss=true">';
    const hostilePost = {
      id: 91,
      title: xssPayload,
      description: `Details: ${xssPayload}`,
      category: 'LOST_FOUND',
      subtype: 'LOST',
      status: 'ACTIVE',
      locationText: xssPayload,
      imageUrl: null,
      authorAlias: 'BlueOwl482',
      createdAt: '2026-11-15T09:30:00Z',
    };

    const { container } = renderWithProviders(
      <PostDetailPage post={hostilePost} isAuthor={false} />,
      {
        initialLang: 'en',
        initialUser: { displayAlias: 'GreenFox107', role: 'STUDENT' },
      },
    );

    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(window.__xss).toBeUndefined();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(xssPayload);
  });

  it('25. UC3 (FR-16): FeedPage passes combined keyword, category, subtype, status and ISO UTC date range filters to searchPosts', async () => {
    const user = userEvent.setup();
    api.searchPosts.mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      last: true,
    });

    renderWithProviders(<FeedPage initialPosts={[]} />, { initialLang: 'en' });

    await user.type(screen.getByLabelText(/Keyword/i), 'umbrella');
    await user.selectOptions(screen.getByLabelText(/Category/i, { selector: 'select' }), 'LOST_FOUND');
    await user.selectOptions(screen.getByLabelText(/Sub-type/i, { selector: 'select' }), 'FOUND');
    await user.selectOptions(screen.getByLabelText(/Status/i, { selector: 'select' }), 'RESOLVED');
    fireEvent.change(screen.getByLabelText(/From date/i), { target: { value: '2026-11-01' } });
    fireEvent.change(screen.getByLabelText(/To date/i), { target: { value: '2026-11-28' } });
    await user.click(screen.getByRole('button', { name: /Apply filters/i }));

    expect(api.searchPosts).toHaveBeenCalledWith({
      keyword: 'umbrella',
      category: 'LOST_FOUND',
      subtype: 'FOUND',
      status: 'RESOLVED',
      from: '2026-11-01T00:00:00Z',
      to: '2026-11-28T23:59:59Z',
      page: 0,
    });
  });

  it('26. UC3 (FR-19, FR-20): PostDetailPage starts an anonymous conversation and routes to /conversations/:id', async () => {
    const user = userEvent.setup();
    const otherPost = {
      id: 42,
      title: 'Lost blue umbrella',
      description: 'Left near library entrance.',
      category: 'LOST_FOUND',
      subtype: 'LOST',
      status: 'ACTIVE',
      locationText: 'Main Library',
      imageUrl: null,
      authorAlias: 'BlueOwl482',
      createdAt: '2026-11-15T09:30:00Z',
    };

    api.startConversation.mockResolvedValueOnce({ id: 309 });

    const { container } = renderWithProviders(
      <Routes>
        <Route path="/posts/:id" element={<PostDetailPage post={otherPost} />} />
        <Route path="/conversations/:id" element={<h1>Opened Thread 309</h1>} />
      </Routes>,
      {
        initialEntries: ['/posts/42'],
        initialLang: 'en',
        initialUser: { displayAlias: 'GreenFox107', role: 'STUDENT' },
      },
    );

    await user.type(screen.getByLabelText(/Private message/i), 'I found your umbrella at the front desk.');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(api.startConversation).toHaveBeenCalledWith(42, {
        content: 'I found your umbrella at the front desk.',
      });
    });
    expect(await screen.findByRole('heading', { name: 'Opened Thread 309' })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/@etu\.edu\.tr/i);
  });

  it('27. UC3 (FR-21, BUG-05): ConversationPage clears the sidebar unread badge when a thread finishes loading', async () => {
    const user = userEvent.setup();
    api.listConversations.mockResolvedValueOnce([
      {
        id: 10,
        postId: 42,
        postTitle: 'Lost blue umbrella',
        counterpartAlias: 'BlueOwl482',
        lastMessagePreview: 'Found near the library.',
        lastMessageAt: '2026-11-29T12:00:00Z',
        unreadCount: 2,
      },
      {
        id: 11,
        postId: 43,
        postTitle: 'Calculus textbook to borrow',
        counterpartAlias: 'GreenFox107',
        lastMessagePreview: 'Still available today?',
        lastMessageAt: '2026-11-29T12:05:00Z',
        unreadCount: 1,
      },
    ]);
    api.getConversationMessages.mockImplementation(async (convId) => [
      {
        id: Number(convId) * 100,
        senderAlias: Number(convId) === 10 ? 'BlueOwl482' : 'GreenFox107',
        content: Number(convId) === 10 ? 'Found near the library.' : 'Still available today?',
        sentAt: '2026-11-29T12:05:00Z',
      },
    ]);

    renderWithProviders(
      <Routes>
        <Route path="/conversations" element={<ConversationPage />} />
        <Route path="/conversations/:id" element={<ConversationPage />} />
      </Routes>,
      {
        initialEntries: ['/conversations'],
        initialLang: 'en',
        initialUser: { displayAlias: 'SilverDeer804', role: 'STUDENT' },
      },
    );

    await waitFor(() => {
      expect(api.getConversationMessages).toHaveBeenCalledWith(10);
    });

    // Thread 10 was loaded so its 2-unread badge clears, while unopened thread 11 keeps its badge
    await waitFor(() => {
      expect(screen.queryByText(/2 unread/i)).not.toBeInTheDocument();
    });
    expect(screen.getByText(/1 unread/i)).toBeInTheDocument();

    // Opening thread 11 loads its messages and clears its unread badge as well
    await user.click(screen.getByRole('link', { name: /GreenFox107/i }));
    await waitFor(() => {
      expect(api.getConversationMessages).toHaveBeenCalledWith(11);
    });
    await waitFor(() => {
      expect(screen.queryByText(/1 unread/i)).not.toBeInTheDocument();
    });
  });
});
