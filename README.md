# GitReview AI

GitReview AI helps developers review GitHub pull requests with AI-assisted feedback. Select a repository and an open pull request to explore its changes, review potential issues, and see suggestions for improving the code and its tests.

## What can you use it for?

- **Prioritize reviews:** See review scores, risk levels, and recent activity on a single dashboard.
- **Explore pull requests:** Browse repositories and find the changes you want to review.
- **Spot potential issues:** Review findings such as security concerns and code smells alongside the affected code.
- **Improve changes:** Use refactoring and test recommendations to guide follow-up work.
- **Revisit review activity:** Browse recent reviews and return to the corresponding pull requests.

AI feedback is a starting point, not a substitute for human review or testing.

## Explore the demo

Choose **Live demo** on the sign-in page to try the application without a GitHub account or AI key. The demo uses sample data, and demo reviews reset when the page is reloaded.

### 1. Start at the dashboard

The dashboard summarizes recent reviews, their scores, risk levels, and merge readiness.

![Demo dashboard showing review scores, risk distribution, and recent reviews](assets/screenshots/dashboard.png)

### 2. Choose a repository

Browse or search the sample repositories, then select **View PRs** to see their open pull requests.

![Demo repository selection screen](assets/screenshots/repositories.png)

### 3. Select a pull request

Search or sort the list, then choose **Review** to open a pull request.

![Open pull requests in the demo](assets/screenshots/pull-requests.png)

### 4. Run a review

Read the pull request description and select **Run AI review**. In the demo, the result comes from sample data.

![Pull request details with the Run AI review button](assets/screenshots/pull-request-details.png)

### 5. Explore the findings

The review shows an overall score, risk level, summary, and categorized findings. Use the severity filter to focus on particular issues.

![Review findings showing a medium-risk code smell](assets/screenshots/review-findings.png)

### 6. Inspect code changes

Switch to **Code changes** to see the changed files and findings alongside the relevant lines.

![Code changes with an inline review finding](assets/screenshots/code-changes.png)

### 7. Review recommendations

Open **Recommendations** for suggested refactoring and tests.

![Refactoring suggestions and test recommendations](assets/screenshots/recommendations.png)

### 8. Revisit recent reviews

Use **Review history** to browse recent activity. Selecting an entry opens the current pull request rather than a historical snapshot.

![Recent reviews in the demo review history](assets/screenshots/review-history.png)

## Ideas for future enhancements

- Add team-level trends and analytics to help identify recurring issues.
- Integrate reviews into CI workflows and notify teams when feedback is ready.
- Preserve historical review snapshots to compare how a pull request changes over time.
- Support customizable review guidelines for different teams and repositories.
- Expand collaboration with comments, assignments, and review status tracking.
