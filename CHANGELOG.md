# Changelog

## 1.2.8

- Static component views now emit refresh:active and refresh:inactive when subscribed, including listeners added after initialization. IntersectionObserver tracks viewport visibility without a polling loop.
- Handle zero-size views becoming visible, document visibility changes and listener removal. Disconnect observers when the view is disposed.
- Follow shadow hosts and assigned slots when checking visibility and scroll parents, including closed shadow roots.
