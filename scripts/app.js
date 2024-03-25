document.addEventListener('DOMContentLoaded', function () {
    const navLinks = document.querySelectorAll('nav a');
    const contents = document.querySelectorAll('.content');
    const iframe = document.querySelector('iframe');
    const blogContent = document.getElementById('blog');

    let iframeReloaded = false;
    let articleListGenerated = false;

    function showContent(contentId) {
        contents.forEach(content => {
            content.style.display = 'none';
            content.style.opacity = 0;
        });

        if (contentId === 'blog') {
            blogContent.style.display = 'block';
            fadeIn(blogContent);
            if (!articleListGenerated) {
                generateArticleList();
            }
        } else {
            const contentToShow = document.getElementById(contentId);
            contentToShow.style.display = 'block';
            fadeIn(contentToShow);
        }

        if (contentId !== 'blog' && blogContent.querySelector('zero-md')) {
            blogContent.innerHTML = '';
            generateArticleList();
        }
    }

    function setActiveLink(clickedLink) {
        navLinks.forEach(link => {
            link.classList.remove('active');
        });
        clickedLink.classList.add('active');
    }

    function refreshIframeContent() {
        iframe.src = iframe.src;
    }

    async function generateArticleList() {
        blogContent.innerHTML = '';
        const articleListContainer = document.createElement('ul');
        articleListGenerated = true;

        const hollowThoughtsHeader = document.createElement('h1');
        hollowThoughtsHeader.textContent = 'Hollow Thoughts';
        blogContent.appendChild(hollowThoughtsHeader);

        for (let i = 1; i <= 3; i++) { // +1 after each new article.md added
            const articleItem = document.createElement('li');
            const articleLink = document.createElement('a');

            const response = await fetch(`/articles/article${i}.md`);
            const markdownContent = await response.text();

            const titleMatch = markdownContent.match(/^#\s*(.*)/m);
            const title = titleMatch ? titleMatch[1] : `Article ${i}`;

            articleLink.setAttribute('href', `/articles/article${i}.md`);
            articleLink.textContent = title;
            articleLink.classList.add('article-link');

            articleItem.appendChild(articleLink);
            articleListContainer.appendChild(articleItem);
        }
        blogContent.appendChild(articleListContainer);
        initializeArticleLinks();

    }

    function initializeArticleLinks() {
        const articleLinks = document.querySelectorAll('.article-link');
        articleLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const articleSrc = link.getAttribute('href');
                renderMarkdown(articleSrc);
            })
            link.addEventListener('contextmenu', event => {
                event.preventDefault();
            });
        });
    }

    function renderMarkdown(src) {
        const zeroMdElement = document.createElement('zero-md');
        zeroMdElement.setAttribute('src', src);

        const template = document.createElement('template');
        template.innerHTML = `
            <link rel="stylesheet" href="styles/markdown.css" />
        `;

        zeroMdElement.appendChild(template);

        const hollowThoughtsHeader = document.createElement('h1');
        hollowThoughtsHeader.textContent = 'Hollow Thoughts';
        
        const blogContent = document.querySelector('#blog');
        blogContent.innerHTML = '';
        blogContent.appendChild(hollowThoughtsHeader);

        const goBackLink = document.createElement('a');
        goBackLink.textContent = 'Go back to article list';
        goBackLink.setAttribute('href', '#');
        goBackLink.classList.add('go-back-link');
        goBackLink.addEventListener('click', () => {
            const blogLink = document.querySelector('nav a[href="#blog"]');
            blogLink.click();
            goBackLink.style.display = 'none';
        });

        blogContent.appendChild(goBackLink);
        blogContent.appendChild(zeroMdElement);
        fadeIn(zeroMdElement);
    }

    function fadeIn(element) {
        element.style.opacity = 0;
        let opacity = 0;
        const fadeInInterval = setInterval(() => {
            opacity += 0.1;
            element.style.opacity = opacity;
            if (opacity >= 1) {
                clearInterval(fadeInInterval);
            }
        }, 50);
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const contentId = link.getAttribute('href').substring(1);
            showContent(contentId);
            setActiveLink(link);
            if (contentId === 'terminal' && !iframeReloaded) {
                refreshIframeContent();
                iframeReloaded = true;
            }
        });
    });

    const blogLink = document.querySelector('nav a[href="#blog"]');
    blogLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (blogContent.querySelector('zero-md')) {
            blogContent.innerHTML = '';
            generateArticleList();
        } else {
            showContent('blog');
            setActiveLink(blogLink);
        }
    });

    const homeLink = document.querySelector('nav a[href="#home"]');
    homeLink.addEventListener('click', (e) => {
        e.preventDefault();
        showContent('home');
        setActiveLink(homeLink);
    });

    showContent('home');
    setActiveLink(homeLink);

    const siteLink = document.querySelector('nav a[href="#site"]');
    siteLink.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveLink(siteLink);
    });

    iframe.addEventListener('load', () => {
        iframeReloaded = false;
    });

});
